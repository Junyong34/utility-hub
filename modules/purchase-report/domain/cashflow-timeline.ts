import type { CostBreakdownItem } from '../../tools/home-buying-funds-calculator/public.ts';
import {
  parseIsoDate,
  resolveExpectedInflow,
  type InflowTiming,
} from './expected-inflow.ts';

export type CashflowTimelineStatus =
  | 'calculated'
  | 'missing-dates'
  | 'missing-cash'
  | 'unconfirmed-order';

export type CashflowEventDirection = 'inflow' | 'outflow' | 'reserve';

export interface CashflowTimelineEvent {
  id: string;
  date: string | null;
  order: number;
  direction: CashflowEventDirection;
  label: string;
  amountWon: number;
  runningBalanceWon: number | null;
  note?: string;
}

export interface PurchaseScheduleInput {
  contractDate?: string;
  interimDate?: string;
  balanceDate?: string;
  loanDisbursementDate?: string;
  expectedInflowDate?: string;
  moveInDate?: string;
}

export interface CashflowTimelineInput {
  purchasePriceWon: number;
  /** null은 미입력이다. 잔액과 부족일을 계산하지 않는다. */
  heldCashWon: number | null;
  emergencyFundWon: number;
  paidDownPaymentWon: number;
  interimPaymentWon?: number;
  desiredLoanWon: number;
  hasDefenseFundInsurance: boolean;
  regionalDefenseFundWon: number;
  expectedInflowWon: number;
  inflowTiming: InflowTiming;
  breakdown: readonly CostBreakdownItem[];
  schedule?: PurchaseScheduleInput;
}

export interface CashflowTimelineResult {
  status: CashflowTimelineStatus;
  startingCashWon: number | null;
  contingencyReserveWon: number;
  startingCashAfterContingencyWon: number | null;
  loanNetInflowWon: number;
  paidAmountAppliedWon: number;
  totalConfirmedInflowWon: number;
  unconfirmedInflowWon: number;
  afterBalanceInflowWon: number;
  totalPlannedOutflowWon: number;
  endingBalanceWon: number | null;
  lowestBalanceWon: number | null;
  lowestBalanceDate: string | null;
  firstShortageDate: string | null;
  events: CashflowTimelineEvent[];
  unconfirmedChecks: string[];
}

const CONTRACT_COST_IDS = new Set(['contract-stamp-tax']);
const LOAN_COST_IDS = new Set(['stamp-tax']);
const MOVE_COST_IDS = new Set([
  'management-deposit',
  'cleaning-fee',
  'moving-fee',
  'interior-fee',
]);

export function buildCashflowTimeline(
  input: CashflowTimelineInput
): CashflowTimelineResult {
  const schedule = input.schedule ?? {};
  const contractDate = parseIsoDate(schedule.contractDate);
  const interimDate = parseIsoDate(schedule.interimDate);
  const balanceDate = parseIsoDate(schedule.balanceDate);
  const loanDisbursementDate =
    parseIsoDate(schedule.loanDisbursementDate) ?? balanceDate;
  const moveInDate = parseIsoDate(schedule.moveInDate) ?? balanceDate;

  const purchasePriceWon = Math.max(0, Math.round(input.purchasePriceWon));
  const emergencyFundWon = Math.max(0, Math.round(input.emergencyFundWon));
  const startingCashWon =
    input.heldCashWon === null
      ? null
      : Math.max(0, Math.round(input.heldCashWon) - emergencyFundWon);

  const downPaymentWon =
    input.breakdown.find(item => item.id === 'down-payment')?.amount ?? 0;
  const contingencyReserveWon =
    input.breakdown.find(item => item.id === 'contingency')?.amount ?? 0;
  const startingCashAfterContingencyWon =
    startingCashWon === null ? null : startingCashWon - contingencyReserveWon;

  const maxInterimWon = Math.max(0, purchasePriceWon - downPaymentWon);
  const interimPaymentWon = Math.min(
    Math.max(0, Math.round(input.interimPaymentWon ?? 0)),
    maxInterimWon
  );
  const grossBalanceWon = Math.max(
    0,
    purchasePriceWon - downPaymentWon - interimPaymentWon
  );

  // 기납부액은 계약금 → 중도금 → 잔금 순으로 1회만 차감한다.
  let remainingPaidWon = Math.max(0, Math.round(input.paidDownPaymentWon));
  const paidOnDownPaymentWon = Math.min(downPaymentWon, remainingPaidWon);
  remainingPaidWon -= paidOnDownPaymentWon;
  const paidOnInterimWon = Math.min(interimPaymentWon, remainingPaidWon);
  remainingPaidWon -= paidOnInterimWon;
  const paidOnBalanceWon = Math.min(grossBalanceWon, remainingPaidWon);
  remainingPaidWon -= paidOnBalanceWon;

  const paidAmountAppliedWon =
    paidOnDownPaymentWon + paidOnInterimWon + paidOnBalanceWon;
  const unpaidDownPaymentWon = downPaymentWon - paidOnDownPaymentWon;
  const unpaidInterimWon = interimPaymentWon - paidOnInterimWon;
  const unpaidGrossBalanceWon = grossBalanceWon - paidOnBalanceWon;

  const desiredLoanWon = Math.max(0, Math.round(input.desiredLoanWon));
  const defenseFundWon = Math.max(0, Math.round(input.regionalDefenseFundWon));
  const loanNetInflowWon =
    desiredLoanWon === 0
      ? 0
      : input.hasDefenseFundInsurance
        ? desiredLoanWon
        : Math.max(0, desiredLoanWon - defenseFundWon);

  const unconfirmedChecks: string[] = [];
  let hasMissingDates = false;
  let hasUnconfirmedOrder = false;

  if (startingCashAfterContingencyWon === null) {
    unconfirmedChecks.push(
      '보유 현금을 입력하면 날짜별 잔액과 부족 여부를 계산할 수 있습니다.'
    );
  }
  const contractItems = input.breakdown.filter(
    item => CONTRACT_COST_IDS.has(item.id) && item.amount > 0
  );
  const hasContractCashEvent =
    unpaidDownPaymentWon > 0 || contractItems.length > 0;

  if (hasContractCashEvent && !contractDate) {
    hasMissingDates = true;
    unconfirmedChecks.push(
      '계약일을 입력하면 계약금·인지세 지출 시점 잔액을 계산할 수 있습니다.'
    );
  }
  if (unpaidInterimWon > 0 && !interimDate) {
    hasMissingDates = true;
    unconfirmedChecks.push(
      '중도금 예정액이 있어 중도금 납부일을 입력해야 날짜별 부족 여부를 알 수 있습니다.'
    );
  }
  if (!balanceDate) {
    hasMissingDates = true;
    unconfirmedChecks.push(
      '잔금일을 입력하면 대출 실행·취득세·잔금 지출 시점의 최저 잔액을 확인할 수 있습니다.'
    );
  }

  const inflowResolution = resolveExpectedInflow({
    expectedInflowWon: input.expectedInflowWon,
    inflowTiming: input.inflowTiming,
    balanceDate: balanceDate ?? undefined,
    expectedInflowDate: schedule.expectedInflowDate,
  });

  if (inflowResolution.hasMissingInflowDate) {
    hasMissingDates = true;
  }
  if (inflowResolution.hasTimingConflictOrUnconfirmed) {
    hasUnconfirmedOrder = true;
  }
  if (inflowResolution.timelineCheckMessage) {
    unconfirmedChecks.push(inflowResolution.timelineCheckMessage);
  }

  const confirmedInflowAmount = inflowResolution.timelineConfirmedWon;
  const unconfirmedInflowWon = inflowResolution.timelineUnconfirmedWon;
  const afterBalanceInflowWon = inflowResolution.afterBalanceConfirmedWon;
  const scheduledInflowDate = inflowResolution.timelineDate;
  const scheduledInflowOrder = inflowResolution.timelineOrder;
  const scheduledInflowLabel = inflowResolution.timelineLabel;

  const draftEvents: Array<Omit<CashflowTimelineEvent, 'runningBalanceWon'>> =
    [];

  if (confirmedInflowAmount > 0 && scheduledInflowDate) {
    draftEvents.push({
      id: 'inflow-expected',
      date: scheduledInflowDate,
      order: scheduledInflowOrder,
      direction: 'inflow',
      label: scheduledInflowLabel,
      amountWon: confirmedInflowAmount,
    });
  }

  if (loanNetInflowWon > 0) {
    draftEvents.push({
      id: 'inflow-loan-net',
      date: loanDisbursementDate,
      order: 20,
      direction: 'inflow',
      label: input.hasDefenseFundInsurance
        ? '신규 대출 실행 (방공제 면제)'
        : '신규 대출 순유입 (방공제 차감 후)',
      amountWon: loanNetInflowWon,
      ...(input.hasDefenseFundInsurance
        ? {}
        : {
            note: `대출 약정액에서 방공제 ${defenseFundWon.toLocaleString('ko-KR')}원 차감 후 유입`,
          }),
    });
  }

  if (unpaidDownPaymentWon > 0) {
    draftEvents.push({
      id: 'outflow-down-payment',
      date: contractDate,
      order: 30,
      direction: 'outflow',
      label: paidOnDownPaymentWon > 0 ? '계약금 잔여분 납부' : '계약금 납부',
      amountWon: unpaidDownPaymentWon,
    });
  }

  if (unpaidInterimWon > 0) {
    draftEvents.push({
      id: 'outflow-interim',
      date: interimDate,
      order: 30,
      direction: 'outflow',
      label: paidOnInterimWon > 0 ? '중도금 잔여분 납부' : '중도금 납부',
      amountWon: unpaidInterimWon,
    });
  }

  if (unpaidGrossBalanceWon > 0) {
    draftEvents.push({
      id: 'outflow-gross-balance',
      date: balanceDate,
      order: 30,
      direction: 'outflow',
      label:
        paidOnBalanceWon > 0
          ? '잔금 지급 (대출·기납부 반영 전 총 잔여분)'
          : '매매 잔금 지급 (총 잔여대금)',
      amountWon: unpaidGrossBalanceWon,
    });
  }

  let otherPlannedCostsSum = 0;
  for (const item of input.breakdown) {
    if (
      item.id === 'down-payment' ||
      item.id === 'balance' ||
      item.id === 'contingency' ||
      item.amount <= 0
    ) {
      continue;
    }

    otherPlannedCostsSum += item.amount;

    let itemDate = balanceDate;
    let itemOrder = 40;
    if (CONTRACT_COST_IDS.has(item.id)) {
      itemDate = contractDate;
      itemOrder = 35;
    } else if (LOAN_COST_IDS.has(item.id)) {
      itemDate = loanDisbursementDate;
      itemOrder = 40;
    } else if (MOVE_COST_IDS.has(item.id)) {
      itemDate = moveInDate;
      itemOrder = 50;
    }

    draftEvents.push({
      id: `outflow-${item.id}`,
      date: itemDate,
      order: itemOrder,
      direction: 'outflow',
      label: item.label,
      amountWon: item.amount,
    });
  }

  const totalConfirmedInflowWon = loanNetInflowWon + confirmedInflowAmount;
  const totalPlannedOutflowWon =
    unpaidDownPaymentWon +
    unpaidInterimWon +
    unpaidGrossBalanceWon +
    otherPlannedCostsSum;
  const endingBalanceWon =
    startingCashAfterContingencyWon === null
      ? null
      : startingCashAfterContingencyWon +
        totalConfirmedInflowWon -
        totalPlannedOutflowWon;

  const status: CashflowTimelineStatus = hasMissingDates
    ? 'missing-dates'
    : startingCashAfterContingencyWon === null
      ? 'missing-cash'
      : hasUnconfirmedOrder
        ? 'unconfirmed-order'
        : 'calculated';

  const sortedDrafts = [...draftEvents].sort((left, right) => {
    const leftDate = left.date ?? '9999-99-99';
    const rightDate = right.date ?? '9999-99-99';
    if (leftDate !== rightDate) {
      return leftDate.localeCompare(rightDate);
    }
    if (left.order !== right.order) {
      return left.order - right.order;
    }
    return left.id.localeCompare(right.id);
  });

  if (status !== 'calculated' || startingCashAfterContingencyWon === null) {
    return {
      status,
      startingCashWon,
      contingencyReserveWon,
      startingCashAfterContingencyWon,
      loanNetInflowWon,
      paidAmountAppliedWon,
      totalConfirmedInflowWon,
      unconfirmedInflowWon,
      afterBalanceInflowWon,
      totalPlannedOutflowWon,
      endingBalanceWon,
      lowestBalanceWon: null,
      lowestBalanceDate: null,
      firstShortageDate: null,
      events: sortedDrafts.map(event => ({
        ...event,
        runningBalanceWon: null,
      })),
      unconfirmedChecks,
    };
  }

  let runningBalance = startingCashAfterContingencyWon;
  let lowestBalanceWon: number | null = startingCashAfterContingencyWon;
  let lowestBalanceDate: string | null = sortedDrafts[0]?.date ?? balanceDate;
  let firstShortageDate: string | null =
    startingCashAfterContingencyWon < 0
      ? (sortedDrafts[0]?.date ?? balanceDate)
      : null;

  const events: CashflowTimelineEvent[] = sortedDrafts.map(event => {
    runningBalance +=
      event.direction === 'inflow' ? event.amountWon : -event.amountWon;

    if (lowestBalanceWon === null || runningBalance < lowestBalanceWon) {
      lowestBalanceWon = runningBalance;
      lowestBalanceDate = event.date;
    }
    if (firstShortageDate === null && runningBalance < 0 && event.date) {
      firstShortageDate = event.date;
    }

    return {
      ...event,
      runningBalanceWon: runningBalance,
    };
  });

  return {
    status,
    startingCashWon,
    contingencyReserveWon,
    startingCashAfterContingencyWon,
    loanNetInflowWon,
    paidAmountAppliedWon,
    totalConfirmedInflowWon,
    unconfirmedInflowWon,
    afterBalanceInflowWon,
    totalPlannedOutflowWon,
    endingBalanceWon,
    lowestBalanceWon,
    lowestBalanceDate,
    firstShortageDate,
    events,
    unconfirmedChecks,
  };
}
