import { resolveHousingRegion } from '../../../housing-region/public.ts';
import {
  SCENARIO_PRESETS,
  evaluateExistingDebt,
} from '../../../purchase-report/public.ts';
import { getDsrPolicyFor } from '../../dsr-calculator/public.ts';
import {
  calculateDefenseFundAmount,
  calculateHomeBuyingFunds,
} from '../../home-buying-funds-calculator/public.ts';
import { calculateLoan } from '../../loan-calculator/public.ts';
import {
  calculateMortgageLimit,
  getMortgagePolicyFor,
  resolveLtvLimit,
  resolvePriceCapLimit,
  type BlockingReason,
} from '../../mortgage-limit-calculator/public.ts';

const PRICE_STEP_WON = 10_000_000;
const MAX_PRICE_STEPS = 100_000;
const LOAN_STEP_WON = 100_000;
/** 월 상환액이 원금에 비례하므로 이 원금의 상환액으로 감당할 대출액을 구한다. */
const REFERENCE_LOAN_WON = 1_000_000_000;

export type BuyerType = 'no-house' | 'first-time' | 'owner';

export interface ExistingDebt {
  balanceWon: number;
  monthlyPaymentWon: number;
  overdraftLimitWon: number;
}

export interface AffordableHomePriceInput {
  regionCode: string;
  buyerType: BuyerType;
  cashWon: number;
  /** 집을 사고도 남겨 둘 비상금 */
  reserveWon: number;
  annualIncomeWon: number;
  monthlyNetIncomeWon: number;
  /** 관리비를 포함하고 대출 상환액은 뺀 월 생활비 */
  monthlyLivingCostWon: number;
  debt: ExistingDebt | null;
  annualRatePercent: number;
  termYears: number;
  asOfDate: string;
}

export type LoanLimitReason = BlockingReason | 'monthly-budget' | 'owner';

export interface AffordablePriceTier {
  /** 1,000만 원 단위. 살 수 있는 가격이 없으면 0 */
  priceWon: number;
  loanWon: number;
  /** 취득 비용과 예비비를 더하고 대출 실수령액을 뺀 현금 */
  requiredCashWon: number;
  annualRatePercent: number;
  monthlyPaymentWon: number;
  /** 이 단계의 소득·생활비 가정에서 기존·신규 대출을 갚고 남는 돈 */
  monthlySurplusWon: number;
  loanLimitedBy: LoanLimitReason;
}

export type AffordableHomePriceResult =
  | CalculatedHomePrice
  | { loanRulesCheckedUntil: string; safe: null; tight: null; max: null };
interface CalculatedHomePrice {
  usableCashWon: number;
  /** 금리·소득·생활비가 나빠져도 매달 적자가 나지 않는 집값 */
  safe: AffordablePriceTier;
  /** 입력한 조건 그대로일 때 매달 적자가 나지 않는 집값 */
  tight: AffordablePriceTier;
  /** 생활비를 따지지 않고 현금과 대출 규제로만 정한 집값 */
  max: AffordablePriceTier;
  safePriceLostToDebtWon: number;
  /** 수도권 유주택자는 대출 기준을 따로 확인해야 해 대출 없이 계산했는지 */
  loanHeldForOwner: boolean;
  /** 대출 기준 확인 기간이 지났으면 마지막 확인일, 아니면 null */
  loanRulesCheckedUntil: null;
}

function getPreset(id: 'base' | 'conservative') {
  const preset = SCENARIO_PRESETS.find(item => item.id === id);
  if (!preset) throw new Error(`시나리오를 찾을 수 없습니다: ${id}`);
  return preset;
}

const BASE = getPreset('base');
const CONSERVATIVE = getPreset('conservative');

function solveTier(
  input: AffordableHomePriceInput,
  preset: typeof BASE,
  keepMonthlyBudget: boolean
): AffordablePriceTier {
  const region = resolveHousingRegion(input.regionCode);
  if (!region) throw new Error('지원하지 않는 지역입니다.');

  const ownedHouseCount = input.buyerType === 'owner' ? 1 : 0;
  const isFirstTime = input.buyerType === 'first-time';
  const heldForOwner = ownedHouseCount > 0 && region.isCapitalArea;
  const annualRatePercent = input.annualRatePercent + preset.rateDeltaPct;
  const termMonths = input.termYears * 12;
  const debt = evaluateExistingDebt({
    debtStatus: input.debt ? 'has-debt' : 'none',
    existingLoans: [],
    existingLoanBalanceWon: input.debt?.balanceWon ?? 0,
    existingMonthlyDebtPaymentWon: input.debt?.monthlyPaymentWon ?? 0,
    overdraftLimitWon: input.debt?.overdraftLimitWon ?? 0,
  });
  const usableCashWon = Math.max(0, input.cashWon - input.reserveWon);
  const defenseFundWon = calculateDefenseFundAmount(region.defenseFundZone);

  const paymentOf = (loanWon: number) =>
    loanWon > 0
      ? calculateLoan(
          loanWon,
          annualRatePercent,
          termMonths,
          'equal-payment',
          false
        ).monthlyPayment
      : 0;
  const monthlyBudgetWon =
    Math.round(input.monthlyNetIncomeWon * (1 + preset.netIncomeDeltaRatio)) -
    Math.round(input.monthlyLivingCostWon * (1 + preset.livingCostDeltaRatio)) -
    debt.effectiveMonthlyPaymentWon;
  const loanWithinMonthlyBudgetWon =
    Math.floor(
      (Math.max(0, monthlyBudgetWon) * REFERENCE_LOAN_WON) /
        paymentOf(REFERENCE_LOAN_WON) /
        LOAN_STEP_WON
    ) * LOAN_STEP_WON;

  // 소득 기준 한도(DSR)는 집값과 무관하고 계산이 무거워 한 번만 구한다.
  const incomeLimitWon = heldForOwner
    ? 0
    : (calculateMortgageLimit({
        salePrice: PRICE_STEP_WON,
        regionCode: input.regionCode,
        ownedHouseCount,
        isFirstTime,
        annualIncome: input.annualIncomeWon,
        existingLoans: debt.effectiveLoans,
        overdraftLimit: debt.effectiveOverdraftLimitWon,
        newLoanRate: annualRatePercent,
        rateType: 'variable',
        termMonths,
        repaymentMethod: 'equal-payment',
        asOfDate: input.asOfDate,
      }).dsrLimit ?? 0);
  const policy = getMortgagePolicyFor(input.asOfDate) ?? undefined;

  const loanAt = (priceWon: number) => {
    if (heldForOwner) return { loanWon: 0, loanLimitedBy: 'owner' as const };

    const limits: { loanLimitedBy: LoanLimitReason; loanWon: number }[] = [
      {
        loanLimitedBy: 'ltv',
        loanWon: resolveLtvLimit({
          policy,
          region,
          ownedHouseCount,
          isFirstTime,
          collateralValue: priceWon,
        }).limit,
      },
      { loanLimitedBy: 'dsr', loanWon: incomeLimitWon },
    ];
    const priceCapWon = resolvePriceCapLimit({
      policy,
      region,
      collateralValue: priceWon,
    });
    if (priceCapWon !== null)
      limits.push({ loanLimitedBy: 'price-cap', loanWon: priceCapWon });
    if (keepMonthlyBudget)
      limits.push({
        loanLimitedBy: 'monthly-budget',
        loanWon: loanWithinMonthlyBudgetWon,
      });

    const lowest = limits.reduce((current, next) =>
      next.loanWon < current.loanWon ? next : current
    );
    // 방공제를 빼면 받을 돈이 없는 대출은 상환 부담만 남긴다.
    return lowest.loanWon > defenseFundWon ? lowest : { ...lowest, loanWon: 0 };
  };

  const at = (steps: number): AffordablePriceTier => {
    const priceWon = steps * PRICE_STEP_WON;
    const { loanWon, loanLimitedBy } = loanAt(priceWon);
    const monthlyPaymentWon = paymentOf(loanWon);
    return {
      priceWon,
      loanWon,
      requiredCashWon: calculateHomeBuyingFunds({
        purchaseType: 'resale',
        salePrice: priceWon,
        loanAmount: loanWon,
        currentCash: 0,
        downPaymentRatio: 10,
        hasDefenseFund: true,
        hasDownPaymentPaid: false,
        isAdjustedArea: region.isTaxAdjusted,
        houseCount: ownedHouseCount,
        // 취득세에 농어촌특별세가 붙지 않는 전용 85㎡ 이하로 본다.
        isOver85m2: false,
        isFirstTime,
        acquisitionTaxReliefType: isFirstTime ? 'first-time' : 'none',
        isTempTwoHouse: false,
        standardPrice: Math.round(priceWon * 0.7),
        regionCode: input.regionCode,
        regionalType: region.defenseFundZone,
        brokerageFeePreset: 'auto',
        lawyerFeePreset: 'auto',
        cleaningFeePreset: 'none',
        movingFeePreset: 'small',
        interiorFeePreset: 'none',
        contingencyRatio: preset.contingencyRatio,
      }).minRequiredCash,
      annualRatePercent,
      monthlyPaymentWon,
      monthlySurplusWon: monthlyBudgetWon - monthlyPaymentWon,
      loanLimitedBy,
    };
  };

  // 집값이 오르면 필요 현금도 늘기만 하므로 이분 탐색으로 경계를 찾는다.
  let affordable = 0;
  let unaffordable = MAX_PRICE_STEPS + 1;
  while (unaffordable - affordable > 1) {
    const middle = Math.floor((affordable + unaffordable) / 2);
    if (at(middle).requiredCashWon <= usableCashWon) affordable = middle;
    else unaffordable = middle;
  }

  if (affordable > 0) return at(affordable);
  return {
    priceWon: 0,
    loanWon: 0,
    requiredCashWon: 0,
    annualRatePercent,
    monthlyPaymentWon: 0,
    monthlySurplusWon: monthlyBudgetWon,
    loanLimitedBy: loanAt(PRICE_STEP_WON).loanLimitedBy,
  };
}

/** 자산·부채·소득·생활비로 살 수 있는 집값을 안전·빠듯·최대 세 단계로 구한다. */
export function calculateAffordableHomePrice(
  input: AffordableHomePriceInput
): AffordableHomePriceResult | null {
  const region = resolveHousingRegion(input.regionCode);
  if (!region) return null;

  const dsrPolicy = getDsrPolicyFor(input.asOfDate);
  if (
    (dsrPolicy.isOutdated || !getMortgagePolicyFor(input.asOfDate)) &&
    input.annualIncomeWon > 0 &&
    !(input.buyerType === 'owner' && region.isCapitalArea)
  ) {
    return {
      safe: null,
      tight: null,
      max: null,
      loanRulesCheckedUntil: dsrPolicy.effectiveTo,
    };
  }
  const safe = solveTier(input, CONSERVATIVE, true);
  return {
    usableCashWon: Math.max(0, input.cashWon - input.reserveWon),
    safe,
    tight: solveTier(input, BASE, true),
    max: solveTier(input, BASE, false),
    safePriceLostToDebtWon: input.debt
      ? solveTier({ ...input, debt: null }, CONSERVATIVE, true).priceWon -
        safe.priceWon
      : 0,
    loanHeldForOwner: input.buyerType === 'owner' && region.isCapitalArea,
    loanRulesCheckedUntil: null,
  };
}
