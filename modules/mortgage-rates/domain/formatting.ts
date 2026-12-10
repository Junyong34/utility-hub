import type { IsoDate, IsoMonth } from './contract.ts';

/** 연율(%) 표시. 값이 없으면 대시 */
export function formatRatePercent(
  value: number | null,
  fractionDigits = 2
): string {
  return value === null ? '—' : `${value.toFixed(fractionDigits)}%`;
}

/** 직전 관측값 대비 변화(bp) */
export function formatChangeBp(changeBp: number | null): string {
  if (changeBp === null) return '변화 정보 없음';
  if (changeBp === 0) return '직전 대비 변동 없음';
  return `직전 대비 ${changeBp > 0 ? '+' : '−'}${Math.abs(changeBp)}bp`;
}

/** `2026-12-09` → `2026.12.09` */
export function formatIsoDateDots(date: IsoDate): string {
  return date.replaceAll('-', '.');
}

/** `2026-11` → `2026년 11월` */
export function formatDisclosureMonth(month: IsoMonth): string {
  const [year, monthPart] = month.split('-');
  return `${year}년 ${Number(monthPart)}월`;
}
