import {
  addDays,
  addMonths,
  endOfMonth,
  formatISO,
  isValid,
  isWeekend,
  parseISO,
} from 'date-fns';

// 월말 기한(2026.3~2028.6)과 주말 이월일 중 겹치는 공휴일·노동절.
// 2026·2027년은 우주항공청 월력요항, 2028년은 월력요항 발표 전 한국천문연구원 달력자료 기준.
// 2028년 월력요항이 나오면 다시 대조한다. 기간 확장 시 이월되는 날짜도 확인한다.
// https://astro.kasi.re.kr/life/post/calendarData?year=2028
const holidaysOnFilingDays = new Set([
  '2027-03-01',
  '2028-05-01', // 노동절. 4월 30일이 일요일이라 걸린다.
  '2028-05-02', // 부처님오신날
]);
// 이후 기한은 공휴일을 대조하지 않아 추정하지 않는다.
const lastCheckedDeadline = '2028-06-30';

/** 소득세법 제105조, 상증세법 제67·68조 및 국세기본법 제5조에 따른 국내 일반 신고 기한. */
export function getTaxFilingDeadline(
  date: string,
  months: 2 | 3 | 6
): string | null {
  if (!/^202[67]-\d{2}-\d{2}$/.test(date)) return null;
  const start = parseISO(date);
  if (!isValid(start)) return null;
  let deadline = endOfMonth(addMonths(start, months));
  while (
    isWeekend(deadline) ||
    holidaysOnFilingDays.has(formatISO(deadline, { representation: 'date' }))
  ) {
    deadline = addDays(deadline, 1);
  }
  const result = formatISO(deadline, { representation: 'date' });
  return result > lastCheckedDeadline ? null : result;
}
