export const LOAN_LIMITS = {
  principal: 1_000_000_000_000,
  annualRate: 100,
  years: 50,
  months: 600,
} as const;

const RATE_SPAN_TENTHS = 20;
const YEAR_SPAN = 10;

export interface LoanConditions {
  annualRate: number;
  months: number;
}

/** 처음 조건에서 바꾼 만큼. 금리는 0.1%p, 기간은 1년 단위 정수다. */
export interface LoanScenarioChange {
  rateTenths: number;
  years: number;
}

export function clampLoanTerm(term: number, mode: 'year' | 'month'): number {
  const max = mode === 'year' ? LOAN_LIMITS.years : LOAN_LIMITS.months;
  return Math.min(Math.max(Math.round(term), 0), max);
}

export function clampLoanPrincipal(principal: number): number {
  return Math.min(Math.max(Math.round(principal), 0), LOAN_LIMITS.principal);
}

/** 부동소수점 오차로 한 칸이 줄지 않도록 반올림한 뒤 버린다. */
function wholeTenths(rate: number): number {
  return Math.floor(Number((rate * 10).toFixed(6)));
}

export function getLoanScenarioBounds({ annualRate, months }: LoanConditions) {
  const shorter = Math.max(0, Math.floor((months - 12) / 12));
  const longer = Math.max(0, Math.floor((LOAN_LIMITS.months - months) / 12));
  return {
    rateTenths: {
      min: 0 - Math.min(RATE_SPAN_TENTHS, wholeTenths(annualRate)),
      max: Math.min(
        RATE_SPAN_TENTHS,
        wholeTenths(LOAN_LIMITS.annualRate - annualRate)
      ),
    },
    years: {
      min: 0 - Math.min(YEAR_SPAN, shorter),
      max: Math.min(YEAR_SPAN, longer),
    },
  };
}

export function applyLoanScenario(
  { annualRate, months }: LoanConditions,
  change: LoanScenarioChange
): LoanConditions {
  return {
    annualRate: Number((annualRate + change.rateTenths / 10).toFixed(4)),
    months: months + change.years * 12,
  };
}
