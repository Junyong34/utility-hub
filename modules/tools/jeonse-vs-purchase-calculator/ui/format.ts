import { formatCurrencyToKoreanUnits } from '../../../../shared/domain/money-formatting.ts';
import type { BreakEvenRate } from '../public.ts';

/** 추정치라서 만 원 단위로 반올림한다. */
export function formatWon(amount: number): string {
  return formatCurrencyToKoreanUnits(
    Math.round(Math.abs(amount) / 10_000) * 10_000
  );
}

/** 비용을 줄이는 금액은 앞에 −를 붙인다. */
export function formatCost(amount: number): string {
  const text = formatWon(amount);
  return amount < 0 && text !== '0원' ? `−${text}` : text;
}

export function formatRate(ratePercent: number): string {
  const text = Math.abs(ratePercent).toFixed(1);
  return `${ratePercent < 0 && text !== '0.0' ? '−' : ''}${text}%`;
}

export function formatBreakEvenRate(result: BreakEvenRate): string {
  if (result.kind !== 'solved') return '없음';
  return `${formatRate(result.ratePercent)}${result.isLowerBound ? ' 이상' : ''}`;
}
