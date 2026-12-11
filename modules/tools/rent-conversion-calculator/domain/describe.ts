import { formatCurrencyToKoreanUnits } from '../../../../shared/domain/money-formatting.ts';
import type { RentConversionSuccess } from './conversion.ts';

/** 어떻게 계산했는지 한 줄로 보여준다. */
export function describeCalculation(result: RentConversionSuccess): string {
  const won = formatCurrencyToKoreanUnits;
  const rate = `${result.ratePercent}%`;

  if (result.mode === 'to-jeonse') {
    return `월세 ${won(result.rentBefore)} × 12개월 ÷ ${rate} = 보증금 ${won(result.convertedAmount)}`;
  }

  const step = `${won(result.convertedAmount)} × ${rate} ÷ 12개월`;
  if (result.rentFreeIncrease !== null) {
    return `${step}이 지금 월세 ${won(result.rentBefore)}보다 커서 월세는 0원`;
  }
  return `${step} = 월 ${won(Math.abs(result.rentAfter - result.rentBefore))}`;
}
