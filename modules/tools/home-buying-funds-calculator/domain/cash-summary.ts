import { resolveCashJudgement, type CashJudgement } from './cash-judgement.ts';
import { summarizePaidAmounts } from './paid-amounts.ts';
import { resolvePurchasePrice } from './purchase-price.ts';
import type { HomeBuyingInput, HomeBuyingResult } from './types.ts';

export interface RequiredCashSummary {
  /** 이미 낸 금액을 뺀, 앞으로 필요한 현금 */
  requiredCash: number;
  judgement: CashJudgement;
}

/** 입력 상단 요약과 결과 카드가 같은 금액·판정을 쓰게 한다. */
export function summarizeRequiredCash(
  input: HomeBuyingInput,
  result: HomeBuyingResult
): RequiredCashSummary {
  const { totalPrice } = resolvePurchasePrice(input);
  const { totalPaidAmount } = summarizePaidAmounts({
    ...input,
    salePrice: totalPrice,
  });
  const requiredCash = Math.max(0, result.minRequiredCash - totalPaidAmount);

  return {
    requiredCash,
    judgement: resolveCashJudgement({
      totalPrice,
      loanExcessAmount: result.loanExcessAmount,
      requiredCash,
      currentCash: input.currentCash,
      isCurrentCashEntered: input.isCurrentCashEntered,
    }),
  };
}
