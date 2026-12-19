import { addMonths, format, isValid, parseISO } from 'date-fns';

/** 허가 후 4개월이 되는 참고일. 입주 가능 여부나 특례 적용은 별도로 확인한다. */
export function getPermitReferenceDate(permitDate: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(permitDate)) return null;
  const date = parseISO(permitDate);
  if (!isValid(date)) return null;
  return format(addMonths(date, 4), 'yyyy-MM-dd');
}
