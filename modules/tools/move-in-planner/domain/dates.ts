import {
  addDays,
  differenceInCalendarDays,
  format,
  isValid,
  parseISO,
} from 'date-fns';
import { ko } from 'date-fns/locale';

/** `yyyy-MM-dd` 형식 날짜 문자열 */
export type DateKey = string;

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isDateKey(value: unknown): value is DateKey {
  return (
    typeof value === 'string' &&
    DATE_KEY_PATTERN.test(value) &&
    isValid(parseISO(value))
  );
}

export function toDateKey(date: Date): DateKey {
  return format(date, 'yyyy-MM-dd');
}

export function addDaysToKey(dateKey: DateKey, amount: number): DateKey {
  return toDateKey(addDays(parseISO(dateKey), amount));
}

/** 오늘 기준 남은 일수. 날짜가 없거나 잘못되면 null */
export function calculateDday(target: string, today: DateKey): number | null {
  if (!isDateKey(target) || !isDateKey(today)) {
    return null;
  }

  return differenceInCalendarDays(parseISO(target), parseISO(today));
}

/** 3 → `D-3`, 0 → `D-DAY`, -2 → `D+2`, null → `D-?` */
export function formatDday(days: number | null): string {
  if (days === null) {
    return 'D-?';
  }

  if (days === 0) {
    return 'D-DAY';
  }

  return days > 0 ? `D-${days}` : `D+${Math.abs(days)}`;
}

/** `2027-01-08` → `01.08 금` */
export function formatShortDate(dateKey: DateKey, withWeekday = true): string {
  if (!isDateKey(dateKey)) {
    return '';
  }

  return format(parseISO(dateKey), withWeekday ? 'MM.dd EEE' : 'MM.dd', {
    locale: ko,
  });
}

/** `2027-01-08` → `2027.01.08` */
export function formatFullDate(dateKey: DateKey): string {
  if (!isDateKey(dateKey)) {
    return '';
  }

  return format(parseISO(dateKey), 'yyyy.MM.dd');
}

/** 시작~종료 기간 표기: `01.09–10`, `01.30–02.02`, 하루면 `01.08 금` */
export function formatDateRange(startDate: DateKey, endDate: DateKey): string {
  if (!isDateKey(startDate)) {
    return '';
  }

  if (!isDateKey(endDate) || endDate === startDate) {
    return formatShortDate(startDate);
  }

  const start = parseISO(startDate);
  const end = parseISO(endDate);
  const sameMonth = format(start, 'yyyy-MM') === format(end, 'yyyy-MM');

  return `${format(start, 'MM.dd')}–${format(end, sameMonth ? 'dd' : 'MM.dd')}`;
}
