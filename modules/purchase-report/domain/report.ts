import { resolveHousingRegion } from '../../housing-region/public.ts';
import type {
  DsrLoanInput,
  DsrRateType,
} from '../../tools/dsr-calculator/public.ts';
import {
  calculateDefenseFundAmount,
  calculateHomeBuyingFunds,
  type AcquisitionTaxReliefType,
  type CostBreakdownItem,
} from '../../tools/home-buying-funds-calculator/public.ts';
import {
  calculateLoan,
  type RepaymentMethod,
} from '../../tools/loan-calculator/public.ts';
import {
  calculateMortgageLimit,
  getBlockingReasonLabel,
  type BlockingReason,
} from '../../tools/mortgage-limit-calculator/public.ts';
import {
  buildCashflowTimeline,
  type CashflowTimelineResult,
} from './cashflow-timeline.ts';
import { evaluateExistingDebt, type DebtStatus } from './existing-debt.ts';
import {
  resolveExpectedInflow,
  type ExpectedInflowResolution,
  type InflowTiming,
} from './expected-inflow.ts';
import {
  evaluatePolicyScope,
  type DisposalPlan,
  type PolicyScopeEvaluation,
} from './policy-scope.ts';
import { buildPreCalcNotices, type PreCalcNotice } from './pre-calc-notices.ts';

export type ScenarioPresetId = 'base' | 'conservative' | 'crisis';
export type { DebtStatus };

export interface ScenarioPreset {
  id: ScenarioPresetId;
  label: string;
  description: string;
  rateDeltaPct: number;
  netIncomeDeltaRatio: number;
  livingCostDeltaRatio: number;
  contingencyRatio: number;
}

export const SCENARIO_PRESETS: readonly ScenarioPreset[] = [
  {
    id: 'base',
    label: '기본 조건',
    description: '입력한 금리·소득·생활비와 예비비 5% 기준',
    rateDeltaPct: 0,
    netIncomeDeltaRatio: 0,
    livingCostDeltaRatio: 0,
    contingencyRatio: 5,
  },
  {
    id: 'conservative',
    label: '보수적 비교',
    description: '금리 +1%p · 월 실수령 −10% · 생활비 +10% · 예비비 10%',
    rateDeltaPct: 1,
    netIncomeDeltaRatio: -0.1,
    livingCostDeltaRatio: 0.1,
    contingencyRatio: 10,
  },
  {
    id: 'crisis',
    label: '위기 조건',
    description: '금리 +2%p · 월 실수령 −20% · 생활비 +20% · 예비비 15%',
    rateDeltaPct: 2,
    netIncomeDeltaRatio: -0.2,
    livingCostDeltaRatio: 0.2,
    contingencyRatio: 15,
  },
] as const;

export interface PurchaseReportInput {
  // 집과 계약
  complexName?: string;
  address?: string;
  regionCode: string;
  exclusiveAreaM2: number;
  purchasePriceWon: number;
  collateralValueWon: number;
  collateralConfirmed: boolean;
  standardPriceWon: number;
  priceSourceLabel: string;
  priceModified: boolean;
  isSampleData: boolean;
  ownedHouseCount: number;
  disposalPlan?: DisposalPlan;
  isFirstTime: boolean;
  acquisitionTaxReliefType: AcquisitionTaxReliefType;
  applicationDate: string;

  // 현재와 미래 자금
  /** null은 미입력이다. 직접 입력한 0원과 구분한다. */
  heldCashWon: number | null;
  emergencyFundWon: number;
  paidDownPaymentWon: number;
  interimPaymentWon?: number;
  expectedInflowWon: number;
  inflowTiming: InflowTiming;
  contractDate?: string;
  interimDate?: string;
  balanceDate?: string;
  loanDisbursementDate?: string;
  expectedInflowDate?: string;
  moveInDate?: string;

  // 소득과 빚
  annualIncomeWon: number | null;
  monthlyNetIncomeWon: number | null;
  debtStatus: DebtStatus;
  existingLoans: DsrLoanInput[];
  /** null은 미입력이다. 직접 입력한 0원과 구분한다. */
  existingLoanBalanceWon?: number | null;
  /** null은 미입력이다. 직접 입력한 0원과 구분한다. */
  existingMonthlyDebtPaymentWon: number | null;
  /** null은 미입력이다. 직접 입력한 0원과 구분한다. */
  overdraftLimitWon: number | null;

  // 신규 대출
  desiredLoanWon: number;
  newLoanRate: number;
  loanRateConfirmed: boolean;
  rateType: DsrRateType;
  termMonths: number;
  repaymentMethod: RepaymentMethod;
  seniorDebtWon: number;
  hasDefenseFundInsurance: boolean;

  // 생활과 입주 비용
  monthlyLivingCostWon: number | null;
  housingFixedCostWon: number;
  managementFeeSource: 'bill' | 'complex-reference' | 'estimated' | 'none';
  managementFeeReferenceMonth?: string;
  monthlySavingsGoalWon: number;
  cleaningFeePreset: 'none' | 'basic' | 'premium' | 'manual';
  manualCleaningFeeWon?: number;
  movingFeePreset: 'small' | 'medium' | 'large' | 'manual';
  manualMovingFeeWon?: number;
  interiorFeePreset: 'none' | 'basic' | 'standard' | 'premium' | 'manual';
  manualInteriorFeeWon?: number;
  manualManagementDepositWon?: number;
  moveInCostsEstimated: boolean;
}

export type ReportStatusCode =
  | 'sufficient'
  | 'cash-shortage'
  | 'timeline-cash-shortage'
  | 'monthly-goal-shortfall'
  | 'over-estimated-limit'
  | 'inflow-order-unconfirmed'
  | 'policy-unverified'
  | 'missing-inputs';

export interface ReportStatusBadge {
  code: ReportStatusCode;
  tone: 'positive' | 'warning' | 'danger' | 'neutral';
  label: string;
  detail: string;
}

export interface MortgageLimitScenarioSummary {
  ltvLimit: number;
  priceCapLimit: number | null;
  dsrLimit: number | null;
  commitmentAmount: number;
  defenseFundAmount: number;
  netDisbursementAmount: number;
  blockingReason: BlockingReason;
  blockingReasonLabel: string;
  improvementTip: string;
  desiredLoanExceedsLimitByWon: number;
}

export interface LoanScheduleRow {
  month: number;
  paymentWon: number;
  principalWon: number;
  interestWon: number;
  remainingBalanceWon: number;
}

export interface MaxLimitComparisonSummary {
  commitmentAmountWon: number;
  netDisbursementAmountWon: number;
  firstMonthPaymentWon: number;
  totalInterestWon: number;
  cashGapDeltaFromDesiredWon: number;
  desiredLoanExceedsLimitByWon: number;
}

export interface ScenarioResult {
  preset: ScenarioPreset;
  appliedAnnualRate: number;
  adjustedMonthlyNetIncomeWon: number;
  adjustedMonthlyLivingCostWon: number;
  /** 보유 현금 미입력 시 null */
  availableCashBeforeBalanceWon: number | null;
  funds: {
    totalRequiredEquity: number;
    minRequiredCash: number;
    /** 보유 현금 미입력 시 null */
    cashGap: number | null;
    acquisitionAndPracticalCostWon: number;
    contingencyWon: number;
    contingencyDeltaFromBaseWon: number;
    breakdown: CostBreakdownItem[];
  };
  loanSchedule: {
    principalWon: number;
    firstMonthPrincipalWon: number;
    firstMonthInterestWon: number;
    firstMonthPaymentWon: number;
    maxMonthlyPaymentWon: number;
    maxMonthlyPaymentMonth: number;
    totalInterestWon: number;
    yearlyCheckpoints: Array<{
      year: number;
      remainingBalanceWon: number;
    }>;
    scheduleRows: LoanScheduleRow[];
  };
  mortgageLimit: MortgageLimitScenarioSummary | null;
  maxLimitComparison: MaxLimitComparisonSummary | null;
  cashflowTimeline: CashflowTimelineResult;
  monthlyCashflow: {
    /** 실수령액·기존 대출 여부·생활비 중 하나라도 미입력이면 null */
    surplusWon: number | null;
    goalGapWon: number | null;
    rateDeltaFromBaseWon: number;
    incomeDeltaFromBaseWon: number;
    livingCostDeltaFromBaseWon: number;
  };
}

export interface PurchaseReportResult {
  policyScope: PolicyScopeEvaluation;
  regionalDefenseFundWon: number;
  expectedInflow: ExpectedInflowResolution;
  preCalcNotices: PreCalcNotice[];
  missingRequiredFields: string[];
  /** 추정 한도 계산에 필요한 미입력 항목 */
  missingLimitFields: string[];
  /** 월 여유 계산에 필요한 미입력 항목 */
  missingMonthlyFields: string[];
  statusBadges: ReportStatusBadge[];
  scenarios: Record<ScenarioPresetId, ScenarioResult>;
}

export const SAMPLE_FEASIBILITY_INPUT: PurchaseReportInput = {
  complexName: '송도 센트럴파크 1차 (가상 사례)',
  address: '인천광역시 연수구 송도동 (예시 사례)',
  regionCode: '28185',
  exclusiveAreaM2: 84,
  purchasePriceWon: 600_000_000,
  collateralValueWon: 600_000_000,
  collateralConfirmed: false,
  standardPriceWon: 420_000_000,
  priceSourceLabel: '가상 예시 사례 (인천 연수구 전용 84㎡)',
  priceModified: false,
  isSampleData: true,
  ownedHouseCount: 0,
  disposalPlan: 'none',
  isFirstTime: false,
  acquisitionTaxReliefType: 'none',
  applicationDate: '2026-12-15',

  heldCashWon: 230_000_000,
  emergencyFundWon: 0,
  paidDownPaymentWon: 0,
  interimPaymentWon: 0,
  expectedInflowWon: 0,
  inflowTiming: 'before-balance',
  contractDate: '2026-12-20',
  interimDate: '',
  balanceDate: '2027-02-20',
  loanDisbursementDate: '',
  expectedInflowDate: '',
  moveInDate: '2027-02-25',

  annualIncomeWon: 90_000_000,
  monthlyNetIncomeWon: 5_500_000,
  debtStatus: 'none',
  existingLoans: [],
  existingLoanBalanceWon: null,
  existingMonthlyDebtPaymentWon: null,
  overdraftLimitWon: null,

  desiredLoanWon: 400_000_000,
  newLoanRate: 4.0,
  loanRateConfirmed: false,
  rateType: 'variable',
  termMonths: 360,
  repaymentMethod: 'equal-payment',
  seniorDebtWon: 0,
  hasDefenseFundInsurance: true,

  monthlyLivingCostWon: 3_300_000,
  housingFixedCostWon: 0,
  managementFeeSource: 'estimated',
  managementFeeReferenceMonth: '2026-10',
  monthlySavingsGoalWon: 300_000,
  cleaningFeePreset: 'basic',
  movingFeePreset: 'medium',
  interiorFeePreset: 'manual',
  manualInteriorFeeWon: 20_000_000,
  manualManagementDepositWon: 0,
  moveInCostsEstimated: true,
};

function roundWon(value: number): number {
  return Math.round(value);
}

function collectMissingMonthlyFields(input: PurchaseReportInput): string[] {
  const missing: string[] = [];

  if (input.monthlyNetIncomeWon === null || input.monthlyNetIncomeWon < 0) {
    missing.push('가구 월 실수령액');
  }
  for (const field of evaluateExistingDebt(input).missingMonthlyFields) {
    if (!missing.includes(field)) {
      missing.push(field);
    }
  }
  if (input.monthlyLivingCostWon === null || input.monthlyLivingCostWon < 0) {
    missing.push('월 생활비');
  }

  return missing;
}

function collectMissingLimitFields(input: PurchaseReportInput): string[] {
  const missing: string[] = [];

  if (input.purchasePriceWon <= 0) {
    missing.push('매수 희망 가격');
  }
  if (!resolveHousingRegion(input.regionCode)) {
    missing.push('지원 지역 선택');
  }
  if (input.annualIncomeWon === null || input.annualIncomeWon < 0) {
    missing.push('심사용 연소득');
  }
  for (const field of evaluateExistingDebt(input).missingLimitFields) {
    if (!missing.includes(field)) {
      missing.push(field);
    }
  }

  return missing;
}

function collectMissingRequiredFields(input: PurchaseReportInput): string[] {
  const missing: string[] = [];
  const appendUnique = (items: readonly string[]) => {
    for (const item of items) {
      if (!missing.includes(item)) {
        missing.push(item);
      }
    }
  };

  if (input.heldCashWon === null) {
    missing.push('보유 현금');
  }
  appendUnique(collectMissingLimitFields(input));
  appendUnique(collectMissingMonthlyFields(input));

  return missing;
}

function calculateSingleScenario({
  input,
  preset,
  policyScope,
  expectedInflow,
  baseScenario,
}: {
  input: PurchaseReportInput;
  preset: ScenarioPreset;
  policyScope: PolicyScopeEvaluation;
  expectedInflow: ExpectedInflowResolution;
  baseScenario?: ScenarioResult;
}): ScenarioResult {
  const region = resolveHousingRegion(input.regionCode);
  const appliedAnnualRate = Math.max(
    0,
    input.newLoanRate + preset.rateDeltaPct
  );
  const baseNetIncome = Math.max(0, input.monthlyNetIncomeWon ?? 0);
  const adjustedMonthlyNetIncomeWon = roundWon(
    baseNetIncome * (1 + preset.netIncomeDeltaRatio)
  );
  const baseLivingCost = Math.max(0, input.monthlyLivingCostWon ?? 0);
  const adjustedMonthlyLivingCostWon = roundWon(
    baseLivingCost * (1 + preset.livingCostDeltaRatio)
  );

  // 수령 시점·수령일·잔금일을 함께 해석한 잔금 전 가용 예정 자금만 반영한다.
  const availableInflowWon = expectedInflow.availableBeforeBalanceWon;
  const availableCashBeforeBalanceWon =
    input.heldCashWon === null
      ? null
      : Math.max(0, input.heldCashWon - input.emergencyFundWon) +
        availableInflowWon;

  const isTempTwoHouse =
    input.ownedHouseCount === 1 &&
    input.disposalPlan === 'dispose-within-deadline';

  const fundsResult = calculateHomeBuyingFunds({
    purchaseType: 'resale',
    salePrice: Math.max(0, input.purchasePriceWon),
    loanAmount: Math.max(0, input.desiredLoanWon),
    currentCash: availableCashBeforeBalanceWon ?? 0,
    downPaymentRatio: 10,
    hasDefenseFund: !input.hasDefenseFundInsurance,
    hasDownPaymentPaid: false,
    ...(input.paidDownPaymentWon > 0
      ? { paidDownPayment: input.paidDownPaymentWon }
      : {}),
    isAdjustedArea: region?.isTaxAdjusted ?? false,
    houseCount: Math.max(0, input.ownedHouseCount),
    isOver85m2: input.exclusiveAreaM2 > 85,
    isFirstTime: input.isFirstTime,
    acquisitionTaxReliefType: input.acquisitionTaxReliefType,
    isTempTwoHouse,
    standardPrice: Math.max(0, input.standardPriceWon),
    ...(region ? { regionCode: input.regionCode } : {}),
    regionalType: region?.defenseFundZone ?? 'overconcentration',
    brokerageFeePreset: 'auto',
    lawyerFeePreset: 'auto',
    cleaningFeePreset: input.cleaningFeePreset,
    ...(input.cleaningFeePreset === 'manual'
      ? { manualCleaningFee: input.manualCleaningFeeWon ?? 0 }
      : {}),
    movingFeePreset: input.movingFeePreset,
    ...(input.movingFeePreset === 'manual'
      ? { manualMovingFee: input.manualMovingFeeWon ?? 0 }
      : {}),
    interiorFeePreset: input.interiorFeePreset,
    ...(input.interiorFeePreset === 'manual'
      ? { manualInteriorFee: input.manualInteriorFeeWon ?? 0 }
      : {}),
    ...(input.manualManagementDepositWon !== undefined
      ? { manualManagementDeposit: input.manualManagementDepositWon }
      : {}),
    contingencyRatio: preset.contingencyRatio,
  });

  const contingencyWon =
    fundsResult.breakdown.find(item => item.id === 'contingency')?.amount ?? 0;
  const acquisitionAndPracticalCostWon = fundsResult.breakdown
    .filter(item => item.id !== 'down-payment' && item.id !== 'balance')
    .reduce((sum, item) => sum + item.amount, 0);

  const loanResult = calculateLoan(
    Math.max(0, input.desiredLoanWon),
    appliedAnnualRate,
    Math.max(1, input.termMonths),
    input.repaymentMethod,
    true
  );
  const schedule = loanResult.schedule ?? [];
  const firstMonth = schedule[0];
  let maxMonthlyPaymentWon = loanResult.monthlyPayment;
  let maxMonthlyPaymentMonth = 1;
  if (schedule.length > 0) {
    maxMonthlyPaymentWon = schedule[0].monthlyPayment;
    maxMonthlyPaymentMonth = 1;
    for (let index = 1; index < schedule.length; index++) {
      if (schedule[index].monthlyPayment > maxMonthlyPaymentWon) {
        maxMonthlyPaymentWon = schedule[index].monthlyPayment;
        maxMonthlyPaymentMonth = index + 1;
      }
    }
  }

  const checkpointYears = [1, 5, 10, 20, 30];
  const yearlyCheckpoints = checkpointYears
    .map(year => {
      const monthIndex = year * 12 - 1;
      const item = schedule[monthIndex];
      return item ? { year, remainingBalanceWon: item.remainingBalance } : null;
    })
    .filter(
      (item): item is { year: number; remainingBalanceWon: number } =>
        item !== null
    );

  const selectedMonths = new Set<number>();
  for (let m = 1; m <= Math.min(12, schedule.length); m++) {
    selectedMonths.add(m);
  }
  for (const milestone of [24, 36, 60, 120, 180, 240, 300, 360]) {
    if (milestone <= schedule.length) {
      selectedMonths.add(milestone);
    }
  }
  if (schedule.length > 0) {
    selectedMonths.add(schedule.length);
  }
  const scheduleRows: LoanScheduleRow[] = [...selectedMonths]
    .sort((a, b) => a - b)
    .map(installmentMonth => {
      const item = schedule[installmentMonth - 1];
      return {
        month: installmentMonth,
        paymentWon: item.monthlyPayment,
        principalWon: item.principal,
        interestWon: item.interest,
        remainingBalanceWon: item.remainingBalance,
      };
    });

  const debtEvaluation = evaluateExistingDebt(input);
  const effectiveLoans = debtEvaluation.effectiveLoans;
  const effectiveOverdraft = debtEvaluation.effectiveOverdraftLimitWon;

  let mortgageLimit: MortgageLimitScenarioSummary | null = null;
  if (
    policyScope.canJudgeMortgageLimit &&
    region &&
    input.annualIncomeWon !== null &&
    input.purchasePriceWon > 0 &&
    debtEvaluation.canCalculateMortgageLimit
  ) {
    const limitResult = calculateMortgageLimit({
      salePrice: input.purchasePriceWon,
      collateralValue:
        input.collateralValueWon > 0
          ? input.collateralValueWon
          : input.purchasePriceWon,
      regionCode: input.regionCode,
      ownedHouseCount: input.ownedHouseCount,
      isFirstTime: input.isFirstTime,
      annualIncome: Math.max(0, input.annualIncomeWon),
      existingLoans: effectiveLoans,
      overdraftLimit: effectiveOverdraft,
      newLoanRate: appliedAnnualRate,
      rateType: input.rateType,
      termMonths: Math.max(1, input.termMonths),
      repaymentMethod:
        input.repaymentMethod === 'lump-sum'
          ? 'equal-payment'
          : input.repaymentMethod,
      seniorDebt: Math.max(0, input.seniorDebtWon),
      hasDefenseFundInsurance: input.hasDefenseFundInsurance,
      asOfDate: input.applicationDate,
    });

    mortgageLimit = {
      ltvLimit: limitResult.ltvLimit,
      priceCapLimit: limitResult.priceCapLimit,
      dsrLimit: limitResult.dsrLimit,
      commitmentAmount: limitResult.commitmentAmount,
      defenseFundAmount: limitResult.defenseFundAmount,
      netDisbursementAmount: limitResult.netDisbursementAmount,
      blockingReason: limitResult.blockingReason,
      blockingReasonLabel: getBlockingReasonLabel(limitResult.blockingReason),
      improvementTip: limitResult.improvementTip,
      desiredLoanExceedsLimitByWon: Math.max(
        0,
        input.desiredLoanWon - limitResult.commitmentAmount
      ),
    };
  }

  const existingPayment = debtEvaluation.effectiveMonthlyPaymentWon;
  const housingFixedCost = Math.max(0, input.housingFixedCostWon);
  const surplusWon =
    collectMissingMonthlyFields(input).length > 0
      ? null
      : adjustedMonthlyNetIncomeWon -
        existingPayment -
        loanResult.monthlyPayment -
        housingFixedCost -
        adjustedMonthlyLivingCostWon;
  const goalGapWon =
    surplusWon === null
      ? null
      : surplusWon - Math.max(0, input.monthlySavingsGoalWon);

  const rateDeltaFromBaseWon = baseScenario
    ? baseScenario.loanSchedule.firstMonthPaymentWon - loanResult.monthlyPayment
    : 0;
  const incomeDeltaFromBaseWon = baseScenario
    ? adjustedMonthlyNetIncomeWon - baseScenario.adjustedMonthlyNetIncomeWon
    : 0;
  const livingCostDeltaFromBaseWon = baseScenario
    ? baseScenario.adjustedMonthlyLivingCostWon - adjustedMonthlyLivingCostWon
    : 0;
  const contingencyDeltaFromBaseWon = baseScenario
    ? contingencyWon - baseScenario.funds.contingencyWon
    : 0;

  const regionalDefenseFundWon = region
    ? calculateDefenseFundAmount(region.defenseFundZone)
    : 0;

  let maxLimitComparison: MaxLimitComparisonSummary | null = null;
  if (mortgageLimit) {
    const limitLoan = calculateLoan(
      mortgageLimit.commitmentAmount,
      appliedAnnualRate,
      Math.max(1, input.termMonths),
      input.repaymentMethod,
      false
    );
    const desiredLoanAmount = Math.max(0, input.desiredLoanWon);
    const desiredNetDisbursementWon =
      desiredLoanAmount === 0
        ? 0
        : input.hasDefenseFundInsurance
          ? desiredLoanAmount
          : Math.max(0, desiredLoanAmount - regionalDefenseFundWon);

    maxLimitComparison = {
      commitmentAmountWon: mortgageLimit.commitmentAmount,
      netDisbursementAmountWon: mortgageLimit.netDisbursementAmount,
      firstMonthPaymentWon: limitLoan.monthlyPayment,
      totalInterestWon: limitLoan.totalInterest,
      cashGapDeltaFromDesiredWon:
        mortgageLimit.netDisbursementAmount - desiredNetDisbursementWon,
      desiredLoanExceedsLimitByWon: mortgageLimit.desiredLoanExceedsLimitByWon,
    };
  }

  const cashflowTimeline = buildCashflowTimeline({
    purchasePriceWon: input.purchasePriceWon,
    heldCashWon: input.heldCashWon,
    emergencyFundWon: input.emergencyFundWon,
    paidDownPaymentWon: input.paidDownPaymentWon,
    interimPaymentWon: input.interimPaymentWon ?? 0,
    desiredLoanWon: input.desiredLoanWon,
    hasDefenseFundInsurance: input.hasDefenseFundInsurance,
    regionalDefenseFundWon,
    expectedInflowWon: input.expectedInflowWon,
    inflowTiming: input.inflowTiming,
    breakdown: fundsResult.breakdown,
    schedule: {
      contractDate: input.contractDate,
      interimDate: input.interimDate,
      balanceDate: input.balanceDate,
      loanDisbursementDate: input.loanDisbursementDate,
      expectedInflowDate: input.expectedInflowDate,
      moveInDate: input.moveInDate,
    },
  });

  return {
    preset,
    appliedAnnualRate,
    adjustedMonthlyNetIncomeWon,
    adjustedMonthlyLivingCostWon,
    availableCashBeforeBalanceWon,
    funds: {
      totalRequiredEquity: fundsResult.totalRequiredEquity,
      minRequiredCash: fundsResult.minRequiredCash,
      cashGap:
        availableCashBeforeBalanceWon === null ? null : fundsResult.cashGap,
      acquisitionAndPracticalCostWon,
      contingencyWon,
      contingencyDeltaFromBaseWon,
      breakdown: fundsResult.breakdown,
    },
    loanSchedule: {
      principalWon: Math.max(0, input.desiredLoanWon),
      firstMonthPrincipalWon: firstMonth?.principal ?? 0,
      firstMonthInterestWon: firstMonth?.interest ?? 0,
      firstMonthPaymentWon: loanResult.monthlyPayment,
      maxMonthlyPaymentWon,
      maxMonthlyPaymentMonth,
      totalInterestWon: loanResult.totalInterest,
      yearlyCheckpoints,
      scheduleRows,
    },
    mortgageLimit,
    maxLimitComparison,
    cashflowTimeline,
    monthlyCashflow: {
      surplusWon,
      goalGapWon,
      rateDeltaFromBaseWon,
      incomeDeltaFromBaseWon,
      livingCostDeltaFromBaseWon,
    },
  };
}

function buildStatusBadges({
  baseScenario,
  policyScope,
  expectedInflow,
  missingRequiredFields,
}: {
  baseScenario: ScenarioResult;
  policyScope: PolicyScopeEvaluation;
  expectedInflow: ExpectedInflowResolution;
  missingRequiredFields: string[];
}): ReportStatusBadge[] {
  const badges: ReportStatusBadge[] = [];
  const { cashGap } = baseScenario.funds;
  const { goalGapWon } = baseScenario.monthlyCashflow;
  const { cashflowTimeline } = baseScenario;

  if (missingRequiredFields.length > 0) {
    badges.push({
      code: 'missing-inputs',
      tone: 'neutral',
      label: '필수 입력 확인 필요',
      detail: `${missingRequiredFields.join(', ')} 입력 후 조건 충족 여부를 확인할 수 있어요.`,
    });
  }

  if (!policyScope.canJudgeMortgageLimit) {
    badges.push({
      code: 'policy-unverified',
      tone: 'warning',
      label: '정책·한도 판정 보류',
      detail:
        policyScope.mortgageLimitHoldReason ??
        '정책 확인이 끝나기 전까지 추정 한도와 충족 판정을 제공하지 않아요.',
    });
  }

  if (expectedInflow.hasTimingConflictOrUnconfirmed) {
    badges.push({
      code: 'inflow-order-unconfirmed',
      tone: 'warning',
      label: expectedInflow.badgeLabel ?? '당일 입금 순서 확인 필요',
      detail:
        expectedInflow.badgeDetail ??
        '수령 시점이 불분명하거나 잔금 후 입금 예정 자금은 잔금 전 가용 현금에서 제외했어요.',
    });
  }

  if (cashGap !== null && cashGap < 0) {
    badges.push({
      code: 'cash-shortage',
      tone: 'danger',
      label: `현금 ${Math.abs(cashGap).toLocaleString('ko-KR')}원 부족`,
      detail:
        '보존할 비상금을 제외한 가용 현금이 구입·입주 필요 현금보다 적어요.',
    });
  }

  if (
    cashflowTimeline.status === 'calculated' &&
    cashflowTimeline.firstShortageDate !== null &&
    cashflowTimeline.lowestBalanceWon !== null &&
    cashflowTimeline.lowestBalanceWon < 0 &&
    (cashGap === null ||
      cashGap >= 0 ||
      cashflowTimeline.lowestBalanceWon < cashGap)
  ) {
    badges.push({
      code: 'timeline-cash-shortage',
      tone: 'danger',
      label: `일정 중 현금 부족 (${cashflowTimeline.firstShortageDate} · 최저 −${Math.abs(cashflowTimeline.lowestBalanceWon).toLocaleString('ko-KR')}원)`,
      detail: `최종 요약과 별도로 ${cashflowTimeline.firstShortageDate}에 현금이 일시적으로 부족할 수 있어요(최종 과부족과 중복 합산하지 않음).`,
    });
  }

  if (goalGapWon !== null && goalGapWon < 0) {
    badges.push({
      code: 'monthly-goal-shortfall',
      tone: 'warning',
      label: `월 목표보다 ${Math.abs(goalGapWon).toLocaleString('ko-KR')}원 부족`,
      detail:
        '신규 대출 원리금과 생활비·고정비를 빼면 설정한 월 저축 목표에 못 미쳐요.',
    });
  }

  if (
    baseScenario.mortgageLimit &&
    baseScenario.mortgageLimit.desiredLoanExceedsLimitByWon > 0
  ) {
    badges.push({
      code: 'over-estimated-limit',
      tone: 'danger',
      label: `추정 한도보다 ${baseScenario.mortgageLimit.desiredLoanExceedsLimitByWon.toLocaleString('ko-KR')}원 초과`,
      detail: `${baseScenario.mortgageLimit.blockingReasonLabel} 기준을 넘어 희망 대출 조정이 필요할 수 있어요.`,
    });
  }

  if (badges.length === 0) {
    badges.push({
      code: 'sufficient',
      tone: 'positive',
      label: '입력한 기본 조건 충족',
      detail:
        '입력한 가정 기준으로 잔금·월 저축 목표·추정 한도 범위 안에 있어요. (은행 승인 보장이 아니며 보수적 비교를 함께 확인하세요.)',
    });
  }

  return badges;
}

export function calculatePurchaseReport(
  input: PurchaseReportInput
): PurchaseReportResult {
  const region = resolveHousingRegion(input.regionCode);
  const regionalDefenseFundWon = region
    ? calculateDefenseFundAmount(region.defenseFundZone)
    : 0;
  const policyScope = evaluatePolicyScope({
    applicationDate: input.applicationDate,
    regionCode: input.regionCode,
    ownedHouseCount: input.ownedHouseCount,
    disposalPlan: input.disposalPlan ?? 'none',
  });

  const expectedInflow = resolveExpectedInflow({
    expectedInflowWon: input.expectedInflowWon,
    inflowTiming: input.inflowTiming,
    balanceDate: input.balanceDate,
    expectedInflowDate: input.expectedInflowDate,
  });

  const preCalcNotices = buildPreCalcNotices({
    collateralConfirmed: input.collateralConfirmed,
    loanRateConfirmed: input.loanRateConfirmed,
    canJudgeMortgageLimit: policyScope.canJudgeMortgageLimit,
    expectedInflowWon: input.expectedInflowWon,
    inflowTiming: input.inflowTiming,
    balanceDate: input.balanceDate,
    expectedInflowDate: input.expectedInflowDate,
    managementFeeSource: input.managementFeeSource,
    moveInCostsEstimated: input.moveInCostsEstimated,
  });

  const missingRequiredFields = collectMissingRequiredFields(input);
  const missingLimitFields = collectMissingLimitFields(input);
  const missingMonthlyFields = collectMissingMonthlyFields(input);

  const base = calculateSingleScenario({
    input,
    preset: SCENARIO_PRESETS[0],
    policyScope,
    expectedInflow,
  });
  const conservative = calculateSingleScenario({
    input,
    preset: SCENARIO_PRESETS[1],
    policyScope,
    expectedInflow,
    baseScenario: base,
  });
  const crisis = calculateSingleScenario({
    input,
    preset: SCENARIO_PRESETS[2],
    policyScope,
    expectedInflow,
    baseScenario: base,
  });

  const statusBadges = buildStatusBadges({
    baseScenario: base,
    policyScope,
    expectedInflow,
    missingRequiredFields,
  });

  return {
    policyScope,
    regionalDefenseFundWon,
    expectedInflow,
    preCalcNotices,
    missingRequiredFields,
    missingLimitFields,
    missingMonthlyFields,
    statusBadges,
    scenarios: {
      base,
      conservative,
      crisis,
    },
  };
}
