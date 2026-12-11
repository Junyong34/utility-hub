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
  getImprovementTip,
  resolveLtvRatio,
  resolvePriceCapLimit,
  type BlockingReason,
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
  useDti?: boolean;
  asOfDate: string;
}

export interface MortgageLimitResult {
  salePrice: number;
  collateralValue: number;
  ltvRatio: number;
  ltvLabel: string;
  ltvLimit: number;
  priceCapLimit: number | null;
  dsrLimit: number;
  dtiLimit: number | null;
  commitmentAmount: number;
  defenseFundAmount: number;
  netDisbursementAmount: number;
  firstMonthPayment: number;
  blockingReason: BlockingReason;
  improvementTip: string;
  appliedStressRate: number;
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
}: {
  annualIncome: number;
  existingLoans: DsrLoanInput[];
  newLoan: DsrLoanInput;
}): number {
  if (annualIncome <= 0 || newLoan.termMonths <= 0) {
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
    annualIncome * (MORTGAGE_LIMIT_POLICY.dtiLimitPercent / 100) -
      existingDtiDebtService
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

  const ltv = resolveLtvRatio({
    region,
    ownedHouseCount,
    isFirstTime: input.isFirstTime,
  });
  const ltvLimit = Math.max(
    0,
    Math.floor(collateralValue * ltv.ratio) - seniorDebt
  );
  const priceCapLimit = resolvePriceCapLimit({ region, collateralValue });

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
    annualIncome > 0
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
      : 0;

  const dtiLimit = input.useDti
    ? solveMaxPrincipalByDti({
        annualIncome,
        existingLoans: combinedExistingLoans,
        newLoan: newMortgageLoan,
      })
    : null;

  const candidates: Array<{ reason: BlockingReason; limit: number }> = [
    { reason: 'ltv', limit: ltvLimit },
    ...(priceCapLimit !== null
      ? [{ reason: 'price-cap' as const, limit: priceCapLimit }]
      : []),
    { reason: 'dsr', limit: dsrLimit },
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
    ltvLimit,
    priceCapLimit,
    dsrLimit,
    dtiLimit,
    commitmentAmount,
    defenseFundAmount,
    netDisbursementAmount,
    firstMonthPayment,
    blockingReason,
    improvementTip: getImprovementTip(blockingReason, {
      ltvRatio: ltv.ratio,
    }),
    appliedStressRate: resolvedPolicy.appliedStressRate,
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
