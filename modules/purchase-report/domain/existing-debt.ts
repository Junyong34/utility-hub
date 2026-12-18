import type { DsrLoanInput } from '../../tools/dsr-calculator/public.ts';

export type DebtStatus = 'unanswered' | 'none' | 'has-debt';

export interface ExistingDebtInput {
  debtStatus: DebtStatus;
  existingLoans: DsrLoanInput[];
  existingLoanBalanceWon?: number | null;
  existingMonthlyDebtPaymentWon: number | null;
  overdraftLimitWon: number | null;
}

export interface ExistingDebtEvaluation {
  canCalculateMonthly: boolean;
  canCalculateMortgageLimit: boolean;
  isStepComplete: boolean;
  needsZeroDebtRecheck: boolean;
  effectiveLoans: DsrLoanInput[];
  effectiveOverdraftLimitWon: number;
  effectiveMonthlyPaymentWon: number;
  missingMonthlyFields: string[];
  missingLimitFields: string[];
  missingStepFields: string[];
}

function appendUnique(target: string[], items: readonly string[]) {
  for (const item of items) {
    if (!target.includes(item)) {
      target.push(item);
    }
  }
}

export function evaluateExistingDebt(
  input: ExistingDebtInput
): ExistingDebtEvaluation {
  if (input.debtStatus === 'none') {
    return {
      canCalculateMonthly: true,
      canCalculateMortgageLimit: true,
      isStepComplete: true,
      needsZeroDebtRecheck: false,
      effectiveLoans: [],
      effectiveOverdraftLimitWon: 0,
      effectiveMonthlyPaymentWon: 0,
      missingMonthlyFields: [],
      missingLimitFields: [],
      missingStepFields: [],
    };
  }

  if (input.debtStatus === 'unanswered') {
    return {
      canCalculateMonthly: false,
      canCalculateMortgageLimit: false,
      isStepComplete: false,
      needsZeroDebtRecheck: false,
      effectiveLoans: [],
      effectiveOverdraftLimitWon: 0,
      effectiveMonthlyPaymentWon: 0,
      missingMonthlyFields: ['기존 대출 보유 여부'],
      missingLimitFields: ['기존 대출 보유 여부'],
      missingStepFields: ['기존 대출 보유 여부'],
    };
  }

  // has-debt: 공란(null)과 명시적 0원을 구분한다.
  const generalBalanceWon =
    input.existingLoans.length > 0
      ? input.existingLoans.reduce(
          (sum, loan) => sum + Math.max(0, loan.balance),
          0
        )
      : (input.existingLoanBalanceWon ?? null);
  const overdraftWon = input.overdraftLimitWon;
  const monthlyWon = input.existingMonthlyDebtPaymentWon;

  const missingMonthlyFields: string[] = [];
  if (monthlyWon === null || monthlyWon < 0) {
    missingMonthlyFields.push('기존 대출 월 상환액');
  }

  const missingLimitFields: string[] = [];
  if (generalBalanceWon === null || generalBalanceWon < 0) {
    missingLimitFields.push('기존 대출 잔액');
  }
  if (overdraftWon === null || overdraftWon < 0) {
    missingLimitFields.push('한도대출 약정 한도');
  }

  const needsZeroDebtRecheck = generalBalanceWon === 0 && overdraftWon === 0;
  if (needsZeroDebtRecheck) {
    missingLimitFields.push('기존 대출 보유 여부 다시 확인');
  }

  const missingStepFields: string[] = [];
  appendUnique(missingStepFields, missingLimitFields);
  appendUnique(missingStepFields, missingMonthlyFields);

  const canCalculateMonthly = missingMonthlyFields.length === 0;
  const canCalculateMortgageLimit = missingLimitFields.length === 0;
  const isStepComplete =
    canCalculateMonthly && canCalculateMortgageLimit && !needsZeroDebtRecheck;

  const effectiveLoans: DsrLoanInput[] =
    generalBalanceWon !== null && generalBalanceWon > 0
      ? input.existingLoans.length > 0
        ? input.existingLoans
        : [
            {
              id: 'existing-loan-1',
              name: '기존 보유 대출',
              loanType: 'credit',
              balance: generalBalanceWon,
              annualRate: 4.5,
              termMonths: 60,
              repaymentMethod: 'equal-payment',
              rateType: 'variable',
              regionType: 'none',
            },
          ]
      : [];

  return {
    canCalculateMonthly,
    canCalculateMortgageLimit,
    isStepComplete,
    needsZeroDebtRecheck,
    effectiveLoans,
    effectiveOverdraftLimitWon:
      overdraftWon !== null && overdraftWon > 0 ? overdraftWon : 0,
    effectiveMonthlyPaymentWon:
      monthlyWon !== null && monthlyWon > 0 ? monthlyWon : 0,
    missingMonthlyFields,
    missingLimitFields,
    missingStepFields,
  };
}
