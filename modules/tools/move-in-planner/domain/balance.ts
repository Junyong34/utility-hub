import type {
  BalanceGroupId,
  BalanceItem,
  PaymentItem,
  PlannerState,
} from './planner-types.ts';

export interface BalanceGroupDefinition {
  id: BalanceGroupId;
  marker: string;
  title: string;
  hint: string;
}

export const BALANCE_GROUPS: readonly BalanceGroupDefinition[] = [
  {
    id: 'total',
    marker: '①',
    title: '총가격',
    hint: '분양가·옵션 또는 매매가',
  },
  {
    id: 'paid',
    marker: '②',
    title: '이미 낸 금액',
    hint: '계약금, 옵션 계약금·중도금 등',
  },
  {
    id: 'upcoming',
    marker: '③',
    title: '앞으로 낼 금액',
    hint: '분양 잔금, 중도금 대출 상환, 기금 상환 등',
  },
  {
    id: 'loan',
    marker: '④',
    title: '대출 실행',
    hint: '집단대출, 주담대, 보금자리론 등',
  },
];

function sumAmounts(items: readonly BalanceItem[]): number {
  return items.reduce((total, item) => total + item.amount, 0);
}

export interface BalanceSummary {
  totalPrice: number;
  paidAmount: number;
  upcomingAmount: number;
  loanAmount: number;
  /** 납부할 잔금 = ① − ② */
  balanceDue: number;
  /** 잔금 필요 현금 = ③ − ④ */
  cashNeeded: number;
  /** ③ − (① − ②). 0이 아니면 합계 불일치 */
  mismatchAmount: number;
  hasMismatch: boolean;
  hasInput: boolean;
}

export function calculateBalanceSummary(
  groups: Record<BalanceGroupId, readonly BalanceItem[]>
): BalanceSummary {
  const totalPrice = sumAmounts(groups.total);
  const paidAmount = sumAmounts(groups.paid);
  const upcomingAmount = sumAmounts(groups.upcoming);
  const loanAmount = sumAmounts(groups.loan);
  const balanceDue = totalPrice - paidAmount;
  const cashNeeded = upcomingAmount - loanAmount;
  const mismatchAmount = upcomingAmount - balanceDue;
  const hasInput = totalPrice > 0 || upcomingAmount > 0;

  return {
    totalPrice,
    paidAmount,
    upcomingAmount,
    loanAmount,
    balanceDue,
    cashNeeded,
    mismatchAmount,
    hasMismatch: hasInput && mismatchAmount !== 0,
    hasInput,
  };
}

export interface BalanceChartDatum {
  id: 'paid' | 'loan' | 'cash';
  label: string;
  value: number;
}

/** 납부 현황 차트: 이미 낸 금액 · 대출 실행 · 내 현금 */
export function buildBalanceChartData(
  summary: BalanceSummary
): BalanceChartDatum[] {
  return [
    {
      id: 'paid',
      label: '이미 낸 금액',
      value: Math.max(summary.paidAmount, 0),
    },
    { id: 'loan', label: '대출 실행', value: Math.max(summary.loanAmount, 0) },
    { id: 'cash', label: '내 현금', value: Math.max(summary.cashNeeded, 0) },
  ];
}

export interface PaymentSummary {
  totalCount: number;
  confirmedCount: number;
  totalAmount: number;
  /** 대출 신청 금액 합계 (대출금에서 나가는 건) */
  loanAmount: number;
  /** 내 부담 금액 (내 돈으로 내는 건) */
  selfAmount: number;
}

export function summarizePayments(
  payments: readonly PaymentItem[]
): PaymentSummary {
  return payments.reduce<PaymentSummary>(
    (summary, payment) => ({
      totalCount: summary.totalCount + 1,
      confirmedCount: summary.confirmedCount + (payment.confirmed ? 1 : 0),
      totalAmount: summary.totalAmount + payment.amount,
      loanAmount:
        summary.loanAmount + (payment.payer === 'loan' ? payment.amount : 0),
      selfAmount:
        summary.selfAmount + (payment.payer === 'self' ? payment.amount : 0),
    }),
    {
      totalCount: 0,
      confirmedCount: 0,
      totalAmount: 0,
      loanAmount: 0,
      selfAmount: 0,
    }
  );
}

export interface PaymentShares {
  loanPercent: number;
  selfPercent: number;
  confirmedPercent: number;
}

/** 납부 내역 비율(0~100 정수). 금액이 있으면 대출금과 내 돈의 합은 항상 100이다. */
export function calculatePaymentShares(summary: PaymentSummary): PaymentShares {
  const loanPercent =
    summary.totalAmount > 0
      ? Math.round((summary.loanAmount / summary.totalAmount) * 100)
      : 0;

  return {
    loanPercent,
    selfPercent: summary.totalAmount > 0 ? 100 - loanPercent : 0,
    confirmedPercent:
      summary.totalCount > 0
        ? Math.round((summary.confirmedCount / summary.totalCount) * 100)
        : 0,
  };
}

/** 배열 안에서 한 항목을 위(-1) 또는 아래(+1)로 옮긴다. 범위를 넘으면 그대로 둔다. */
export function moveItem<T>(
  items: readonly T[],
  index: number,
  offset: -1 | 1
): T[] {
  const target = index + offset;

  if (
    index < 0 ||
    index >= items.length ||
    target < 0 ||
    target >= items.length
  ) {
    return [...items];
  }

  const next = [...items];
  const [moved] = next.splice(index, 1);
  next.splice(target, 0, moved);
  return next;
}

export function selectBalanceSummary(state: PlannerState): BalanceSummary {
  return calculateBalanceSummary(state.balance.groups);
}
