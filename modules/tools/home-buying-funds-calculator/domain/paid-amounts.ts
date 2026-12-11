/**
 * 이미 납부한 금액(계약금·옵션·중도금 1~n차) 정규화 및 합계 계산
 */

export interface PaidAmountsInput {
  salePrice: number;
  downPaymentRatio: number;
  hasDownPaymentPaid?: boolean;
  paidDownPayment?: number;
  paidOptionAmount?: number;
  paidInterimPayments?: readonly number[];
}

export interface PaidAmountsSummary {
  paidDownPayment: number;
  paidOptionAmount: number;
  paidInterimPayments: number[];
  paidInterimTotal: number;
  totalPaidAmount: number;
  hasAnyPaidAmount: boolean;
  usedLegacyDownPaymentFlag: boolean;
}

function normalizeNonNegativeWon(value: number | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return 0;
  }
  return Math.floor(value);
}

/**
 * 사용자가 입력한 기납부 금액(계약금·옵션·중도금 1~n차)을 정규화하고 합계를 반환한다.
 * 기존 공유 URL(?hasDownPaymentPaid=true)과의 호환을 위해, 새 필드에 입력값이 전혀 없고
 * hasDownPaymentPaid가 true인 경우에만 매매가 × 계약금 비율을 기납부 계약금으로 간주한다.
 */
export function summarizePaidAmounts(
  input: PaidAmountsInput
): PaidAmountsSummary {
  const rawDownPayment = normalizeNonNegativeWon(input.paidDownPayment);
  const paidOptionAmount = normalizeNonNegativeWon(input.paidOptionAmount);
  const paidInterimPayments = (input.paidInterimPayments ?? []).map(amount =>
    normalizeNonNegativeWon(amount)
  );
  const paidInterimTotal = paidInterimPayments.reduce(
    (sum, amount) => sum + amount,
    0
  );

  const hasExplicitEntries =
    rawDownPayment > 0 ||
    paidOptionAmount > 0 ||
    paidInterimPayments.length > 0;

  const usedLegacyDownPaymentFlag =
    !hasExplicitEntries && Boolean(input.hasDownPaymentPaid);

  const paidDownPayment = usedLegacyDownPaymentFlag
    ? Math.floor(
        Math.max(0, input.salePrice) *
          (Math.max(0, input.downPaymentRatio) / 100)
      )
    : rawDownPayment;

  const totalPaidAmount = paidDownPayment + paidOptionAmount + paidInterimTotal;

  return {
    paidDownPayment,
    paidOptionAmount,
    paidInterimPayments,
    paidInterimTotal,
    totalPaidAmount,
    hasAnyPaidAmount: totalPaidAmount > 0,
    usedLegacyDownPaymentFlag,
  };
}
