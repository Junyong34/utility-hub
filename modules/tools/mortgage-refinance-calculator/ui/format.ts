import { formatCurrencyToKoreanUnits } from '../../../../shared/domain/money-formatting.ts';

/** 추정이 섞인 금액이라 만 원 단위로 반올림한다. */
export const roundToManWon = (amount: number) =>
  Math.round(amount / 10_000) * 10_000;

export const formatWon = (amount: number) =>
  formatCurrencyToKoreanUnits(Math.abs(roundToManWon(amount)));

/** 한 달 이자처럼 작은 금액은 천 원 단위까지 보여 준다. 예: 12만 5천원 */
export function formatThousandWon(amount: number): string {
  const thousands = Math.round(Math.abs(amount) / 1_000);
  const rest = thousands % 10;
  if (rest === 0) return formatCurrencyToKoreanUnits(thousands * 1_000);
  const head = formatCurrencyToKoreanUnits((thousands - rest) * 1_000);
  return thousands < 10 ? `${rest}천원` : `${head.slice(0, -1)} ${rest}천원`;
}

/** 유지와 비교한 금액. 만 원보다 작은 차이는 같다고 본다. */
export function formatSavingWon(savingWon: number): string {
  const text = formatWon(savingWon);
  if (text === formatWon(0)) return '같아요';
  return `${text} ${savingWon > 0 ? '적어요' : '많아요'}`;
}

export function formatDuration(months: number): string {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return [years > 0 ? `${years}년` : '', rest > 0 ? `${rest}개월` : '']
    .filter(Boolean)
    .join(' ');
}

export const formatRatePercent = (ratePercent: number) =>
  `연 ${ratePercent.toFixed(2)}%`;
