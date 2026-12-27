import { formatCurrencyToKoreanUnits } from '../../../shared/domain/money-formatting.ts';
import { resolveHousingRegion } from '../../housing-region/public.ts';
import { getDsrPolicyFor } from '../../tools/dsr-calculator/public.ts';
import {
  calculateMortgageLimit,
  getMortgagePolicyFor,
  type MortgageLimitResult,
} from '../../tools/mortgage-limit-calculator/public.ts';
import { TEN_MILLION_WON, MAX_TEN_MILLION_UNITS } from './explore-filters.ts';
import {
  DEFAULT_QUICK_CALC_CONDITIONS,
  calculateApartmentFunds,
  type ApartmentQuickCalcConditions,
} from './quick-calculation.ts';

/** 예산은 취득세에 농어촌특별세가 붙지 않는 국민평형 면적으로 역산한다. */
const BUDGET_AREA_M2 = 84;

export interface ApartmentBudget {
  heldCashWon: number;
  annualIncomeWon: number;
  /** 대출을 제외해도 예산 수정과 리포트에 쓸 연소득은 보존한다. */
  cashOnly?: true;
  ownedHouseCount: number;
  reliefType: 'none' | 'first-time';
}

export interface ApartmentBudgetResult {
  /** 보유 현금으로 감당할 수 있는 가장 높은 집값(1,000만 원 단위). 없으면 0 */
  maxPriceWon: number | null;
  mortgage: MortgageLimitResult | null;
  /** 그 가격에서 받을 수 있는 대출 약정액 */
  loanWon: number;
  requiredCashWon: number;
  /** 수도권 유주택자의 대출 기준은 따로 확인해야 해 대출 없이 계산했는지 */
  loanHeldForOwner: boolean;
  /** 대출 기준 확인 기간이 지났으면 마지막 확인일, 아니면 null */
  loanRulesCheckedUntil: string | null;
}

export interface CalculateBudgetLoanInput {
  regionCode: string;
  priceWon: number;
  annualIncomeWon: number;
  conditions: Omit<ApartmentQuickCalcConditions, 'desiredLoanWon'>;
  asOfDate: string;
}

function isLoanHeldForOwner(regionCode: string, ownedHouseCount: number) {
  return (
    ownedHouseCount >= 1 &&
    Boolean(resolveHousingRegion(regionCode)?.isCapitalArea)
  );
}

/** 이 가격의 집을 살 때 소득과 지역 규제로 받을 수 있는 대출 약정액 */
function budgetMortgage({
  regionCode,
  priceWon,
  annualIncomeWon,
  conditions,
  asOfDate,
}: CalculateBudgetLoanInput): MortgageLimitResult | null {
  if (
    !annualIncomeWon ||
    isLoanHeldForOwner(regionCode, conditions.ownedHouseCount) ||
    !getMortgagePolicyFor(asOfDate) ||
    getDsrPolicyFor(asOfDate).isOutdated
  )
    return null;

  return calculateMortgageLimit({
    salePrice: priceWon,
    regionCode,
    ownedHouseCount: conditions.ownedHouseCount,
    isFirstTime: conditions.reliefType === 'first-time',
    annualIncome: annualIncomeWon,
    existingLoans: [],
    overdraftLimit: 0,
    newLoanRate: Number.parseFloat(conditions.annualRateText) || 0,
    rateType: 'variable',
    termMonths: conditions.termYears * 12,
    repaymentMethod:
      conditions.repaymentMethod === 'lump-sum'
        ? 'equal-payment'
        : conditions.repaymentMethod,
    asOfDate,
  });
}

export function calculateBudgetLoanWon(
  input: CalculateBudgetLoanInput
): number | null {
  if (
    !input.annualIncomeWon ||
    isLoanHeldForOwner(input.regionCode, input.conditions.ownedHouseCount)
  )
    return 0;
  return budgetMortgage(input)?.commitmentAmount ?? null;
}

export function solveApartmentBudget({
  budget,
  regionCode,
  asOfDate,
}: {
  budget: ApartmentBudget;
  regionCode: string;
  asOfDate: string;
}): ApartmentBudgetResult | null {
  if (!resolveHousingRegion(regionCode)) return null;

  const loanHeldForOwner = isLoanHeldForOwner(
    regionCode,
    budget.ownedHouseCount
  );
  const annualIncomeWon = budget.cashOnly ? 0 : budget.annualIncomeWon;
  const policy = getDsrPolicyFor(asOfDate);
  if (
    annualIncomeWon &&
    !loanHeldForOwner &&
    (policy.isOutdated || !getMortgagePolicyFor(asOfDate))
  ) {
    return {
      maxPriceWon: null,
      mortgage: null,
      loanWon: 0,
      requiredCashWon: 0,
      loanHeldForOwner,
      loanRulesCheckedUntil: policy.effectiveTo,
    };
  }
  const conditions = {
    ...DEFAULT_QUICK_CALC_CONDITIONS,
    ownedHouseCount: budget.ownedHouseCount,
    reliefType: budget.reliefType,
  };
  const at = (units: number) => {
    const priceWon = units * TEN_MILLION_WON;
    const mortgage = budgetMortgage({
      regionCode,
      priceWon,
      annualIncomeWon,
      conditions,
      asOfDate,
    });
    const loanWon = mortgage?.commitmentAmount ?? 0;
    return {
      mortgage,
      priceWon,
      loanWon,
      requiredCashWon: calculateApartmentFunds({
        regionCode,
        priceWon,
        areaM2: BUDGET_AREA_M2,
        loanWon,
        conditions,
        deductDefenseFund: true,
      }).minRequiredCash,
    };
  };

  // 집값이 오르면 필요 현금도 늘기만 하므로 이분 탐색으로 경계를 찾는다.
  let affordable = 0;
  let unaffordable = MAX_TEN_MILLION_UNITS + 1;
  while (unaffordable - affordable > 1) {
    const middle = Math.floor((affordable + unaffordable) / 2);
    if (at(middle).requiredCashWon <= budget.heldCashWon) affordable = middle;
    else unaffordable = middle;
  }

  const best = affordable > 0 ? at(affordable) : null;

  return {
    maxPriceWon: best?.priceWon ?? 0,
    loanWon: best?.loanWon ?? 0,
    requiredCashWon: best?.requiredCashWon ?? 0,
    loanHeldForOwner,
    mortgage: best?.mortgage ?? null,
    loanRulesCheckedUntil: null,
  };
}

/** 보유 현금에서 필요 현금을 뺀 차이를 문장 끝으로 쓴다. */
export function describeCashGap(gapWon: number): string {
  if (gapWon === 0) return '딱 맞게 살 수 있어요';
  const amount = formatCurrencyToKoreanUnits(Math.abs(gapWon));
  return gapWon > 0 ? `사고 ${amount}이 남아요` : `사려면 ${amount}이 부족해요`;
}

function isWonAmount(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0;
}

/** 브라우저에 남은 값을 읽을 때 형식이 맞는 예산만 돌려준다. */
export function parseApartmentBudget(value: unknown): ApartmentBudget | null {
  if (typeof value !== 'object' || value === null) return null;
  const {
    heldCashWon,
    annualIncomeWon,
    ownedHouseCount,
    reliefType,
    cashOnly,
  } = value as Record<string, unknown>;
  if (
    !isWonAmount(heldCashWon) ||
    !isWonAmount(annualIncomeWon) ||
    (cashOnly !== undefined && cashOnly !== true) ||
    !isWonAmount(ownedHouseCount) ||
    (reliefType !== 'none' && reliefType !== 'first-time')
  )
    return null;
  return {
    heldCashWon,
    annualIncomeWon,
    ownedHouseCount,
    reliefType,
    ...(cashOnly && { cashOnly }),
  };
}
