import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import { Badge } from '@/shared/ui/badge';
import { cn } from '@/shared/ui/class-names';
import type {
  ApartmentSaleRecord,
  ApartmentSummary,
} from '../domain/contract.ts';

export interface ApartmentSummaryCardProps {
  complex: ApartmentSummary;
  representativeSale: ApartmentSaleRecord | null;
  selected: boolean;
  onSelect: (complexId: string) => void;
  buttonRef?: (element: HTMLButtonElement | null) => void;
}

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[0].slice(-2)}.${parts[1]}.${parts[2]}`;
}

function formatCompactArea(areaM2: number): string {
  const floorVal = Math.floor(areaM2);
  return `${floorVal}㎡대 (${areaM2}㎡)`;
}

export function ApartmentSummaryCard({
  complex,
  representativeSale,
  selected,
  onSelect,
  buttonRef,
}: ApartmentSummaryCardProps) {
  const title = complex.phaseLabel
    ? `${complex.name} (${complex.phaseLabel})`
    : complex.name;

  const metaParts = [complex.legalDong];
  if (complex.approvalYear) metaParts.push(`${complex.approvalYear}년`);
  if (complex.households)
    metaParts.push(`${complex.households.toLocaleString('ko-KR')}세대`);

  const coverageState = complex.salesCoverageState ?? 'complete';
  const showEmptySales =
    !representativeSale &&
    coverageState === 'complete' &&
    complex.saleStatus === 'empty';

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={() => onSelect(complex.id)}
      aria-pressed={selected}
      data-complex-id={complex.id}
      className={cn(
        'w-full border-s-2 px-3.5 py-2.5 text-start transition-colors duration-180 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset motion-reduce:transition-none',
        selected
          ? 'border-s-primary bg-cream-soft'
          : 'border-s-transparent bg-canvas hover:bg-surface'
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 break-keep [overflow-wrap:anywhere] text-[0.9375rem] font-semibold text-foreground">
          {title}
        </span>
        <div className="flex shrink-0 items-center gap-1.5">
          {complex.isSampleData ? (
            <Badge variant="cream" className="px-1.5 py-0 text-[10px]">
              예시 데이터
            </Badge>
          ) : null}
          {selected ? (
            <span className="rounded bg-cream px-1.5 py-0.5 text-[10px] font-semibold text-sunshine-900 dark:text-primary-text">
              선택됨
            </span>
          ) : null}
        </div>
      </div>

      {representativeSale ? (
        <p className="mt-0.5 text-lg leading-snug font-bold tracking-tight text-foreground tabular-nums">
          {formatCurrencyToKoreanUnits(representativeSale.priceWon)}{' '}
          <span className="inline-block text-caption font-normal text-muted-foreground">
            {formatCompactArea(representativeSale.exclusiveAreaM2)} ·{' '}
            {formatShortDate(representativeSale.contractDate)}
          </span>
        </p>
      ) : showEmptySales ? (
        <p className="mt-0.5 text-xs font-medium text-muted-foreground">
          최근 12개월 확인된 거래 없음
        </p>
      ) : complex.saleStatus === 'deferred' ? null : (
        <p className="mt-0.5 text-xs font-medium text-muted-foreground">
          거래 확인 중 · 직접 입력 가능
        </p>
      )}

      <p className="mt-0.5 text-caption text-muted-foreground tabular-nums">
        {metaParts.join(' · ')}
      </p>

      {complex.disambiguationNote ? (
        <p className="mt-0.5 text-caption font-medium text-foreground/75">
          {complex.disambiguationNote}
        </p>
      ) : null}
    </button>
  );
}
