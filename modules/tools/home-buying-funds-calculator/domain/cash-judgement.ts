export interface CashJudgementInput {
  totalPrice: number;
  /** 실제 받는 대출금이 취득가액을 넘는 금액 */
  loanExcessAmount: number;
  requiredCash: number;
  currentCash: number;
  /** 보유 현금 칸을 직접 채웠는지. 0원과 미입력을 구분한다. */
  isCurrentCashEntered?: boolean;
}

export type CashJudgement =
  | { status: 'awaiting-price' }
  | { status: 'loan-exceeds-price' }
  | { status: 'awaiting-cash' }
  | { status: 'exact' }
  | { status: 'shortage' | 'surplus'; amount: number };

/** 필요한 값을 모두 확인한 뒤에만 부족·여유를 판정한다. */
export function resolveCashJudgement({
  totalPrice,
  loanExcessAmount,
  requiredCash,
  currentCash,
  isCurrentCashEntered = false,
}: CashJudgementInput): CashJudgement {
  if (totalPrice <= 0) return { status: 'awaiting-price' };
  if (loanExcessAmount > 0) return { status: 'loan-exceeds-price' };
  if (currentCash <= 0 && !isCurrentCashEntered) {
    return { status: 'awaiting-cash' };
  }

  const gap = currentCash - requiredCash;
  if (gap === 0) return { status: 'exact' };
  return gap > 0
    ? { status: 'surplus', amount: gap }
    : { status: 'shortage', amount: -gap };
}
