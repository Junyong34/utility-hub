import { splitMonths } from './duration.ts';

export type TermUnit = 'year' | 'month';

/**
 * 년·월 단위를 바꿔도 개월 수를 잃지 않는 기간 입력값.
 * `extraMonths`는 연 단위로 볼 때 1년이 안 되는 나머지이고, 월 단위에서는 항상 0이다.
 */
export interface TermInput {
  value: number;
  extraMonths: number;
}

export function termToMonths(
  { value, extraMonths }: TermInput,
  unit: TermUnit
): number {
  return unit === 'year' ? value * 12 + extraMonths : value;
}

export function monthsToTerm(months: number, unit: TermUnit): TermInput {
  if (unit === 'month') return { value: months, extraMonths: 0 };
  const split = splitMonths(months);
  return { value: split.years, extraMonths: split.months };
}

/** 저장된 나머지 개월은 연 단위이고 1~11일 때만 쓴다. */
export function normalizeExtraMonths(
  extraMonths: unknown,
  unit: TermUnit | undefined
): number {
  return unit === 'year' &&
    typeof extraMonths === 'number' &&
    Number.isInteger(extraMonths) &&
    extraMonths > 0 &&
    extraMonths < 12
    ? extraMonths
    : 0;
}

/** 공유 주소에는 나머지 개월 칸이 없어, 딱 떨어지지 않는 기간은 월 단위로 싣는다. */
export function toShareableTerm(
  term: TermInput,
  unit: TermUnit | undefined
): { value: number; unit: TermUnit | undefined } {
  return unit === 'year' && term.extraMonths > 0
    ? { value: termToMonths(term, unit), unit: 'month' }
    : { value: term.value, unit };
}
