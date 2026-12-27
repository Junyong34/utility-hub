import type { LoanCalculationResult } from './loan-calculation.ts';

export type RepaymentUnit = 'year' | 'month';

export interface RepaymentPeriod {
  /** 1부터 시작하는 상환 연차 또는 회차. 달력 연도가 아니다. */
  index: number;
  months: number;
  principal: number;
  interest: number;
  cumulativeInterest: number;
  remainingBalance: number;
}

export interface RepaymentSeries {
  unit: RepaymentUnit;
  periods: RepaymentPeriod[];
  /** 원금이 이자보다 많아지는 첫 기간. 끝까지 많아지지 않으면 null이다. */
  principalLeadsFrom: number | null;
  firstPayment: number;
  lastPayment: number;
}

/** 2년 이하는 월, 그보다 길면 12회차씩 묶는다. */
export function getRepaymentUnit(months: number): RepaymentUnit {
  return months <= 24 ? 'month' : 'year';
}

/**
 * 월별 상환표를 기간별 금액으로 묶는다.
 * 월별 표는 매달 반올림해 마지막에 몇백 원이 남을 수 있다. 누적값의 차이로
 * 기간별 금액을 구해 합계를 대출금과 총이자에 맞춘다.
 */
export function buildRepaymentSeries(
  principal: number,
  { schedule = [], totalInterest }: LoanCalculationResult,
  unit: RepaymentUnit
): RepaymentSeries {
  const size = unit === 'year' ? 12 : 1;
  const periods: RepaymentPeriod[] = [];
  let paidInterest = 0;
  let previousBalance = principal;
  let previousInterest = 0;

  for (let start = 0; start < schedule.length; start += size) {
    const group = schedule.slice(start, start + size);
    const isLast = start + size >= schedule.length;
    paidInterest += group.reduce((sum, item) => sum + item.interest, 0);
    const cumulativeInterest = isLast
      ? totalInterest
      : Math.min(paidInterest, totalInterest);
    const remainingBalance = isLast
      ? 0
      : Math.min(group[group.length - 1].remainingBalance, previousBalance);

    periods.push({
      index: periods.length + 1,
      months: group.length,
      principal: previousBalance - remainingBalance,
      interest: cumulativeInterest - previousInterest,
      cumulativeInterest,
      remainingBalance,
    });
    previousBalance = remainingBalance;
    previousInterest = cumulativeInterest;
  }

  return {
    unit,
    periods,
    principalLeadsFrom:
      periods.find(period => period.principal > period.interest)?.index ?? null,
    firstPayment: schedule[0]?.monthlyPayment ?? 0,
    lastPayment: schedule[schedule.length - 1]?.monthlyPayment ?? 0,
  };
}
