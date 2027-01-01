import {
  resolveHousingRegion,
  type HousingRegion,
} from '../../../housing-region/public.ts';
import {
  calculateAnnualDebtService,
  getDsrPolicyFor,
  resolveDsrPolicy,
  solveMaxPrincipalByDsr,
  type DsrLoanInput,
  type DsrPolicySelection,
  type DsrRateType,
  type DsrRegionType,
} from '../../dsr-calculator/public.ts';
import { calculateDefenseFundAmount } from '../../home-buying-funds-calculator/public.ts';
import { calculateLoan } from '../../loan-calculator/public.ts';
import {
  MORTGAGE_LIMIT_POLICY,
  getMortgagePolicyFor,
  type MortgagePolicy,
  getImprovementTip,
  resolveLtvLimit,
  resolvePriceCapLimit,
  type BlockingReason,
  type MortgageIncomeCriterion,
  type MortgageLoanPreset,
} from './policies.ts';

export type MortgageLimitRepaymentMethod = 'equal-payment' | 'equal-principal';

export interface MortgageLimitInput {
  salePrice: number;
  collateralValue?: number;
  regionCode: string;
  ownedHouseCount: number;
  isFirstTime: boolean;
  annualIncome: number;
  existingLoans: DsrLoanInput[];
  overdraftLimit: number;
  newLoanRate: number;
  rateType: DsrRateType;
  introductoryPeriodMonths?: number;
  termMonths?: number;
  repaymentMethod: MortgageLimitRepaymentMethod;
  seniorDebt?: number;
  hasDefenseFundInsurance?: boolean;
  /** 직접 지정한 LTV 비율(%). null/undefined면 지역·주택수·생애최초 규정을 자동 적용합니다. */
  customLtvPercent?: number | null;
  /** 자동 LTV에 적용할 대출 종류. 기본값은 은행 주담대입니다. */
  loanPreset?: MortgageLoanPreset;
  /** 소득 심사 기준. 기본값 'dsr'(은행권 스트레스 DSR), 'dti'(정책대출 등 DTI 단독 적용). */
  incomeCriterion?: MortgageIncomeCriterion;
  /** 적용할 DTI 비율(%). 기본값은 incomeCriterion='dti'일 때 60%, 'dsr'일 때 40%입니다. */
  dtiLimitPercent?: number;
  /** 수도권·규제지역 총액 상한 적용 여부. 기본값은 incomeCriterion='dti'일 때 false, 'dsr'일 때 true입니다. */
  applyPriceCap?: boolean;
  useDti?: boolean;
  asOfDate: string;
}

export interface MortgageLimitResult {
  salePrice: number;
  collateralValue: number;
  ltvRatio: number;
  ltvLabel: string;
  isCustomLtv: boolean;
  ltvLimit: number;
  priceCapLimit: number | null;
  priceCapApplied: boolean;
  incomeCriterion: MortgageIncomeCriterion;
  dsrLimit: number | null;
  dtiLimit: number | null;
  dtiLimitPercent: number;
  commitmentAmount: number;
  defenseFundAmount: number;
  netDisbursementAmount: number;
  firstMonthPayment: number;
  blockingReason: BlockingReason;
  bindingReasons: BlockingReason[];
  improvementTip: string;
  appliedStressRate: number;
  policyVerified: boolean;
  mortgagePolicy: MortgagePolicy;
  policySelection: DsrPolicySelection;
  regionCode: string;
  region: HousingRegion;
  dsrRegionType: Exclude<DsrRegionType, 'none'>;
}

const BINARY_SEARCH_MAX_PRINCIPAL = 1_000_000_000_000;
const BINARY_SEARCH_STEPS = 60;

function roundCurrency(value: number): number {
  return Math.round(value);
}

function buildCombinedExistingLoans(
  existingLoans: DsrLoanInput[],
  overdraftLimit: number
): DsrLoanInput[] {
  const normalizedOverdraft = Math.max(0, roundCurrency(overdraftLimit));

  if (normalizedOverdraft <= 0) {
    return existingLoans;
  }

  return [
    ...existingLoans,
    {
      id: 'overdraft-limit',
      name: '마이너스통장 한도',
      loanType: 'credit',
      balance: normalizedOverdraft,
      annualRate: MORTGAGE_LIMIT_POLICY.overdraftAssumedAnnualRate,
      termMonths: MORTGAGE_LIMIT_POLICY.overdraftAssumedTermMonths,
      repaymentMethod: 'equal-payment',
      rateType: 'variable',
      regionType: 'none',
    },
  ];
}

function buildNewMortgageLoanInput({
  newLoanRate,
  termMonths,
  repaymentMethod,
  rateType,
  introductoryPeriodMonths,
  dsrRegionType,
}: {
  newLoanRate: number;
  termMonths: number;
  repaymentMethod: MortgageLimitRepaymentMethod;
  rateType: DsrRateType;
  introductoryPeriodMonths?: number;
  dsrRegionType: Exclude<DsrRegionType, 'none'>;
}): DsrLoanInput {
  const isHybrid = rateType === 'mixed' || rateType === 'periodic';

  return {
    id: 'new-mortgage',
    name: '신규 주택담보대출',
    loanType: 'mortgage',
    balance: 0,
    annualRate: Math.max(0, newLoanRate),
    termMonths,
    repaymentMethod,
    rateType,
    regionType: dsrRegionType,
    ...(isHybrid
      ? {
          introductoryPeriodMonths: Math.min(
            Math.max(1, roundCurrency(introductoryPeriodMonths ?? 60)),
            termMonths
          ),
        }
      : {}),
  };
}

function solveMaxPrincipalByDti({
  annualIncome,
  existingLoans,
  newLoan,
  dtiLimitPercent,
}: {
  annualIncome: number;
  existingLoans: DsrLoanInput[];
  newLoan: DsrLoanInput;
  dtiLimitPercent: number;
}): number {
  if (annualIncome <= 0 || newLoan.termMonths <= 0 || dtiLimitPercent <= 0) {
    return 0;
  }

  const existingDtiDebtService = existingLoans.reduce((sum, loan) => {
    if (loan.loanType === 'mortgage') {
      return sum + calculateAnnualDebtService(loan).totalAnnualDebtService;
    }

    // DTI에서 신용대출·마이너스통장 등 기타부채는 연간 이자만 반영합니다.
    const annualInterest = roundCurrency(
      Math.max(0, loan.balance) * (Math.max(0, loan.annualRate) / 100)
    );
    return sum + annualInterest;
  }, 0);

  const availableAnnualDebtService = roundCurrency(
    annualIncome * (dtiLimitPercent / 100) - existingDtiDebtService
  );

  if (availableAnnualDebtService <= 0) {
    return 0;
  }

  let low = 0;
  let high = BINARY_SEARCH_MAX_PRINCIPAL;

  for (let index = 0; index < BINARY_SEARCH_STEPS; index += 1) {
    const middle = Math.floor((low + high) / 2);
    const annualDebtService = calculateAnnualDebtService(
      { ...newLoan, balance: middle },
      0
    ).totalAnnualDebtService;

    if (annualDebtService <= availableAnnualDebtService) {
      low = middle;
      continue;
    }

    high = middle;
  }

  return low;
}

export function calculateMortgageLimit(
  input: MortgageLimitInput
): MortgageLimitResult {
  const region = resolveHousingRegion(input.regionCode);
  if (!region) {
    throw new RangeError(
      `지원하지 않는 소재지 코드입니다: ${input.regionCode}`
    );
  }

  const selectedPolicy = getMortgagePolicyFor(input.asOfDate);
  const mortgagePolicy = selectedPolicy ?? MORTGAGE_LIMIT_POLICY;
  const salePrice = Math.max(0, roundCurrency(input.salePrice));
  const collateralValue = Math.max(
    0,
    roundCurrency(input.collateralValue ?? input.salePrice)
  );
  const ownedHouseCount = Math.max(0, Math.floor(input.ownedHouseCount));
  const annualIncome = Math.max(0, roundCurrency(input.annualIncome));
  const seniorDebt = Math.max(0, roundCurrency(input.seniorDebt ?? 0));
  const termMonths = Math.max(
    1,
    roundCurrency(input.termMonths ?? MORTGAGE_LIMIT_POLICY.defaultTermMonths)
  );
  const newLoanRate = Math.max(0, input.newLoanRate);

  const incomeCriterion: MortgageIncomeCriterion =
    input.incomeCriterion ?? 'dsr';
  const defaultDtiPercent =
    incomeCriterion === 'dti'
      ? mortgagePolicy.policyLoanDefaultDtiPercent
      : mortgagePolicy.dtiLimitPercent;
  const dtiLimitPercent = Math.min(
    100,
    Math.max(1, input.dtiLimitPercent ?? defaultDtiPercent)
  );
  const applyPriceCap = input.applyPriceCap ?? incomeCriterion !== 'dti';

  const hasCustomLtv =
    input.customLtvPercent !== undefined &&
    input.customLtvPercent !== null &&
    Number.isFinite(input.customLtvPercent);
  const normalizedCustomLtvPercent = hasCustomLtv
    ? Math.min(100, Math.max(0, Number(input.customLtvPercent)))
    : null;

  const ltv =
    normalizedCustomLtvPercent !== null
      ? {
          ratio: normalizedCustomLtvPercent / 100,
          label: `직접 설정 ${normalizedCustomLtvPercent}%`,
          limit: Math.floor(
            collateralValue * (normalizedCustomLtvPercent / 100)
          ),
        }
      : resolveLtvLimit({
          region,
          policy: mortgagePolicy,
          ownedHouseCount,
          isFirstTime: input.isFirstTime,
          collateralValue,
          loanPreset: input.loanPreset,
        });
  const ltvLimit = Math.max(0, ltv.limit - seniorDebt);
  const priceCapLimit = applyPriceCap
    ? resolvePriceCapLimit({ region, collateralValue, policy: mortgagePolicy })
    : null;

  const dsrRegionType: Exclude<DsrRegionType, 'none'> =
    region.isCapitalArea || region.isRegulated ? 'capital' : 'local';
  const policySelection = getDsrPolicyFor(input.asOfDate);
  const combinedExistingLoans = buildCombinedExistingLoans(
    input.existingLoans,
    input.overdraftLimit
  );
  const newMortgageLoan = buildNewMortgageLoanInput({
    newLoanRate,
    termMonths,
    repaymentMethod: input.repaymentMethod,
    rateType: input.rateType,
    introductoryPeriodMonths: input.introductoryPeriodMonths,
    dsrRegionType,
  });

  const resolvedPolicy = resolveDsrPolicy({
    policyVersion: policySelection.preset.version,
    lenderGroup: 'bank',
    existingLoans: combinedExistingLoans,
    newLoan: newMortgageLoan,
  });

  const dsrLimit =
    incomeCriterion === 'dsr'
      ? annualIncome > 0
        ? solveMaxPrincipalByDsr({
            annualIncome,
            policyContext: {
              policyVersion: policySelection.preset.version,
              lenderGroup: 'bank',
              existingLoans: combinedExistingLoans,
              newLoan: newMortgageLoan,
            },
            existingLoans: combinedExistingLoans,
            newLoan: newMortgageLoan,
          }).principal
        : 0
      : null;

  const shouldCalculateDti = incomeCriterion === 'dti' || Boolean(input.useDti);
  const dtiLimit = shouldCalculateDti
    ? solveMaxPrincipalByDti({
        annualIncome,
        existingLoans: combinedExistingLoans,
        newLoan: newMortgageLoan,
        dtiLimitPercent,
      })
    : null;

  const candidates: Array<{ reason: BlockingReason; limit: number }> = [
    { reason: 'ltv', limit: ltvLimit },
    ...(priceCapLimit !== null
      ? [{ reason: 'price-cap' as const, limit: priceCapLimit }]
      : []),
    ...(dsrLimit !== null ? [{ reason: 'dsr' as const, limit: dsrLimit }] : []),
    ...(dtiLimit !== null ? [{ reason: 'dti' as const, limit: dtiLimit }] : []),
  ];

  let bindingCandidate = candidates[0];
  for (const candidate of candidates.slice(1)) {
    if (candidate.limit < bindingCandidate.limit) {
      bindingCandidate = candidate;
    }
  }

  const commitmentAmount = bindingCandidate.limit;
  const blockingReason = bindingCandidate.reason;

  const defenseFundAmount = input.hasDefenseFundInsurance
    ? 0
    : calculateDefenseFundAmount(region.defenseFundZone);
  const netDisbursementAmount = Math.max(
    0,
    commitmentAmount - defenseFundAmount
  );

  const firstMonthPayment =
    commitmentAmount > 0
      ? calculateLoan(
          commitmentAmount,
          newLoanRate,
          termMonths,
          input.repaymentMethod,
          false
        ).monthlyPayment
      : 0;

  return {
    salePrice,
    collateralValue,
    ltvRatio: ltv.ratio,
    ltvLabel: ltv.label,
    isCustomLtv: normalizedCustomLtvPercent !== null,
    ltvLimit,
    priceCapLimit,
    priceCapApplied: applyPriceCap,
    incomeCriterion,
    dsrLimit,
    dtiLimit,
    dtiLimitPercent,
    commitmentAmount,
    defenseFundAmount,
    netDisbursementAmount,
    firstMonthPayment,
    blockingReason,
    bindingReasons: candidates
      .filter(c => c.limit === commitmentAmount)
      .map(c => c.reason),
    improvementTip: getImprovementTip(blockingReason, {
      ltvRatio: ltv.ratio,
      dtiLimitPercent,
    }),
    appliedStressRate:
      incomeCriterion === 'dsr' ? resolvedPolicy.appliedStressRate : 0,
    mortgagePolicy,
    policyVerified:
      selectedPolicy !== null &&
      (incomeCriterion === 'dti' || !policySelection.isOutdated),
    policySelection,
    regionCode: input.regionCode,
    region,
    dsrRegionType,
  };
}

export interface HomeBuyingFundsHandoffQueryInput {
  salePrice?: number;
  regionCode: string;
  ownedHouseCount: number;
  isFirstTime: boolean;
  region: HousingRegion;
  commitmentAmount?: number;
  defenseFundAmount: number;
  hasDefenseFundInsurance: boolean;
}

/**
 * 비용계산기로 전달할 URL 쿼리를 만듭니다.
 * 개인 금액(매매가·대출 약정액·방공제액·연소득·기존 대출·마이너스통장 한도)은
 * 개인정보 보호를 위해 URL에 넣지 않고 sessionStorage(handoff)로만 전달합니다.
 */
export function buildHomeBuyingFundsHandoffPath(
  params: HomeBuyingFundsHandoffQueryInput
): string {
  const applyDefenseFund =
    !params.hasDefenseFundInsurance && params.defenseFundAmount > 0;
  const search = new URLSearchParams({
    regionCode: params.regionCode,
    ownedHouseCount: String(Math.max(0, Math.floor(params.ownedHouseCount))),
    isFirstTime: String(params.isFirstTime),
    isAdjustedArea: String(params.region.isTaxAdjusted),
    regionalType: params.region.defenseFundZone,
    hasDefenseFund: String(applyDefenseFund),
  });

  return `/tools/home-buying-funds-calculator?${search.toString()}`;
}
