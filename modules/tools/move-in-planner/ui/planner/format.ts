import { formatCurrencyToKoreanUnits } from '../../public';

/** 186000000 → `186,000,000원` */
export function formatWon(amount: number): string {
  return `${Math.round(amount).toLocaleString('ko-KR')}원`;
}

/** 186000000 → `1억 8,600만원` */
export function formatWonShort(amount: number): string {
  return formatCurrencyToKoreanUnits(Math.round(amount));
}
