import { StatTile } from '@/shared/ui/stat-tile';
import {
  formatAreaResult,
  type SupplyAreaComparisonResult,
} from '../public.ts';

interface SupplyAreaComparisonViewProps {
  result: SupplyAreaComparisonResult | null;
}

/** 전용 평수와 공급 평형을 나란히 보여준다. */
export function SupplyAreaComparisonView({
  result,
}: SupplyAreaComparisonViewProps) {
  if (!result) {
    return null;
  }

  if (!result.ok) {
    return (
      <p role="alert" className="text-sm text-destructive">
        공급면적은 전용면적보다 작을 수 없어요. 분양 공고의 공급면적(㎡)을 다시
        확인해 주세요.
      </p>
    );
  }

  const { comparison } = result;

  return (
    <div data-testid="supply-comparison" className="grid gap-3 sm:grid-cols-3">
      <StatTile
        label="전용"
        value={`${formatAreaResult(comparison.exclusivePyeong)}평`}
        hint={`${formatAreaResult(comparison.exclusiveSquareMeters)}㎡`}
        emphasis
      />
      <StatTile
        label="공급 (평형)"
        value={`${formatAreaResult(comparison.supplyPyeong)}평형`}
        hint={`${formatAreaResult(comparison.supplySquareMeters)}㎡`}
      />
      <StatTile
        label="전용률"
        value={`${formatAreaResult(comparison.exclusiveRatioPercent)}%`}
        hint={`주거공용 ${formatAreaResult(comparison.commonSquareMeters)}㎡`}
      />
    </div>
  );
}
