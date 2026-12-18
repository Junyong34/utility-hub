import { evaluateExistingDebt } from './existing-debt.ts';
import type { PurchaseReportInput } from './report.ts';

export type ReportStepId = 1 | 2 | 3 | 4 | 5;

/**
 * 입력을 마친 단계를 순서대로 돌려준다.
 * 매수가와 희망 대출은 예시 기본값이 있어, 사용자가 확인한 단계만 완료로 본다.
 */
export function resolveCompletedSteps(
  input: PurchaseReportInput,
  confirmedSteps: ReadonlySet<ReportStepId>
): ReportStepId[] {
  const debtComplete = evaluateExistingDebt(input).isStepComplete;

  const completion: Record<ReportStepId, boolean> = {
    1:
      confirmedSteps.has(1) &&
      input.purchasePriceWon > 0 &&
      Boolean(input.regionCode),
    2: input.heldCashWon !== null,
    3:
      input.annualIncomeWon !== null &&
      input.monthlyNetIncomeWon !== null &&
      debtComplete,
    4:
      confirmedSteps.has(4) &&
      input.desiredLoanWon > 0 &&
      input.newLoanRate > 0,
    5: input.monthlyLivingCostWon !== null,
  };

  return ([1, 2, 3, 4, 5] as const).filter(step => completion[step]);
}
