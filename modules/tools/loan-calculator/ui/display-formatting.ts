import { formatCurrencyToKoreanUnits } from '../../../../shared/domain/money-formatting.ts';

export const currencyFormatter = new Intl.NumberFormat('ko-KR', {
  style: 'currency',
  currency: 'KRW',
  maximumFractionDigits: 0,
});

/** Date 객체를 한글 날짜 형식으로 표시합니다. */
export function formatDateToKorean(date: Date): string {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  return `${year}년 ${month}월 ${day}일`;
}

/** 비교하는 자리에서 쓰는 만 원 단위 금액. 1만 원보다 작으면 원 단위로 둔다. */
export function formatRoundedWon(amount: number): string {
  return formatCurrencyToKoreanUnits(
    Math.abs(amount) < 10_000 ? amount : Math.round(amount / 10_000) * 10_000
  );
}
