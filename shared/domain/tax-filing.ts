import {
  addDays,
  addMonths,
  endOfMonth,
  formatISO,
  isValid,
  isWeekend,
  parseISO,
} from 'date-fns';

// 2026년 발생분의 월말 기한(2026.3~2027.6)과 주말 이월일 중 겹치는 공휴일.
// 우주항공청 2026·2027년 월력요항 기준. 연도 확장 시 이월되는 날짜도 확인한다.
const holidaysOnFilingDays = new Set(['2027-03-01']);

/** 소득세법 제105조, 상증세법 제67·68조 및 국세기본법 제5조에 따른 국내 일반 신고 기한. */
export function getTaxFilingDeadline(
  date: string,
  months: 2 | 3 | 6
): string | null {
  if (!/^2026-\d{2}-\d{2}$/.test(date)) return null;
  const start = parseISO(date);
  if (!isValid(start)) return null;
  let deadline = endOfMonth(addMonths(start, months));
  while (
    isWeekend(deadline) ||
    holidaysOnFilingDays.has(formatISO(deadline, { representation: 'date' }))
  ) {
    deadline = addDays(deadline, 1);
  }
  return formatISO(deadline, { representation: 'date' });
}
