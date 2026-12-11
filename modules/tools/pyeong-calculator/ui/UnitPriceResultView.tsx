import { StatTile } from '@/shared/ui/stat-tile';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import {
  PRICE_BASES,
  formatAreaInputEcho,
  type PriceBasis,
  type UnitPrice,
} from '../public.ts';

export const PRICE_BASIS_LABELS: Record<PriceBasis, string> = {
  supply: '공급면적 기준',
  exclusive: '전용면적 기준',
};

interface UnitPriceResultViewProps {
  areas: Record<PriceBasis, number | null>;
  unitPrices: Record<PriceBasis, UnitPrice | null>;
}

/** 공급·전용 기준 평단가를 나란히 보여준다. 입력하지 않은 면적은 계산하지 않는다. */
export function UnitPriceResultView({
  areas,
  unitPrices,
}: UnitPriceResultViewProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {PRICE_BASES.map(basis => {
        const area = areas[basis];
        const unitPrice = unitPrices[basis];

        return unitPrice && area !== null ? (
          <StatTile
            key={basis}
            label={`${PRICE_BASIS_LABELS[basis]} (${formatAreaInputEcho(area)}㎡)`}
            value={`평당 ${formatCurrencyToKoreanUnits(unitPrice.perPyeong)}`}
            hint={`㎡당 ${formatCurrencyToKoreanUnits(unitPrice.perSquareMeter)}`}
          />
        ) : (
          <StatTile
            key={basis}
            label={PRICE_BASIS_LABELS[basis]}
            value="—"
            hint={`위에서 ${basis === 'supply' ? '공급면적' : '전용면적'}을 올바르게 입력하면 보여요.`}
          />
        );
      })}
    </div>
  );
}
