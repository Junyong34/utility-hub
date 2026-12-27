import { formatCurrencyToKoreanUnits } from '../../../../shared/domain/money-formatting.ts';

const roundTo = (amount: number, unit: number) =>
  formatCurrencyToKoreanUnits(Math.round(Math.abs(amount) / unit) * unit);

/** 추정이 섞인 금액이라 만 원 단위로 반올림한다. */
export const formatWon = (amount: number) => roundTo(amount, 10_000);

/** 한 달 이자처럼 작은 금액은 천 원 단위까지 보여 준다. */
export const formatThousandWon = (amount: number) => roundTo(amount, 1_000);

export function formatSignedWon(amount: number): string {
  const text = formatWon(amount);
  if (text === formatWon(0)) return text;
  return `${amount < 0 ? '−' : '+'}${text}`;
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
