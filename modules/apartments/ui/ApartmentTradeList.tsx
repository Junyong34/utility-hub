import { CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import type { ApartmentSaleRecord } from '../domain/contract.ts';
import {
  computePricePerPyeongManWon,
  formatCompactKoreanWon,
  formatShortContractDate,
  isDirectDeal,
} from '../domain/price-summary.ts';

export interface ApartmentTradeListProps {
  records: readonly ApartmentSaleRecord[];
  totalCount: number;
  selectedSaleId: string | null;
  priceModified?: boolean;
  maxPriceWon: number | null;
  canHighlightMaxPrice: boolean;
  showAllTrades: boolean;
  hasMoreTrades: boolean;
  hiddenCount: number;
  onSelectSalePrice: (record: ApartmentSaleRecord) => void;
  onToggleShowAllTrades: () => void;
}

const GRID_COLUMNS_CLASS =
  'grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 px-3 @min-[23rem]/trades:grid-cols-[4rem_minmax(0,1fr)_4rem_2rem_1rem]';

/**
 * 넓은 거래 목록은 열을 맞추고, 좁을 때는 거래 조건을 금액 아래에 배치한다.
 */
export function ApartmentTradeList({
  records,
  totalCount,
  selectedSaleId,
  priceModified,
  maxPriceWon,
  canHighlightMaxPrice,
  showAllTrades,
  hasMoreTrades,
  hiddenCount,
  onSelectSalePrice,
  onToggleShowAllTrades,
}: ApartmentTradeListProps) {
  const uniqueAreas = new Set(records.map(r => r.exclusiveAreaM2));
  const singleAreaM2 =
    uniqueAreas.size === 1 ? records[0]?.exclusiveAreaM2 : null;

  return (
    <div
      className="@container/trades space-y-2"
      data-testid="apartment-trade-list"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="tabular-nums">
          거래 목록 {totalCount}건
          {singleAreaM2 !== null ? ` · 전용 ${singleAreaM2}㎡` : ''}
        </span>
        <span>행을 누르면 계산에 반영</span>
      </div>

      <div className="overflow-hidden rounded-lg border border-hairline-soft bg-canvas">
        <div
          className={cn(
            showAllTrades && records.length > 6
              ? 'max-h-[420px] overflow-y-auto'
              : ''
          )}
        >
          <div
            aria-hidden="true"
            className={cn(
              GRID_COLUMNS_CLASS,
              'sticky top-0 z-10 hidden border-b @min-[23rem]/trades:grid border-hairline-soft bg-surface/95 py-2 text-caption font-medium text-muted-foreground backdrop-blur'
            )}
          >
            <span>계약일</span>
            <span>거래가</span>
            <span className="text-end">면적</span>
            <span className="text-end">층</span>
            <span className="sr-only">선택</span>
          </div>

          <ul className="divide-y divide-hairline-soft">
            {records.map(record => {
              const isProtected = priceModified && selectedSaleId === record.id;
              const isActive = !priceModified && selectedSaleId === record.id;
              const directDeal = isDirectDeal(record.dealingType);
              const isHighest =
                canHighlightMaxPrice &&
                maxPriceWon !== null &&
                record.priceWon === maxPriceWon;
              const pyeongMan = computePricePerPyeongManWon(
                record.priceWon,
                record.exclusiveAreaM2
              );
              const metaParts = [
                pyeongMan !== null
                  ? `평당 ${pyeongMan.toLocaleString('ko-KR')}만`
                  : null,
                record.aptDong ?? null,
                record.registrationDate ? '등기완료' : null,
              ].filter((part): part is string => part !== null);

              const ariaLabel = `${record.contractDate} ${formatCurrencyToKoreanUnits(record.priceWon)} 전용 ${record.exclusiveAreaM2}㎡ ${record.floor}층${directDeal ? ' 직거래' : ''} ${isActive ? '적용됨' : isProtected ? '직접 수정한 가격 유지' : '이 가격으로 계산'}`;

              return (
                <li key={record.id}>
                  <button
                    type="button"
                    aria-pressed={isActive}
                    disabled={isProtected}
                    aria-label={ariaLabel}
                    onClick={() => onSelectSalePrice(record)}
                    className={cn(
                      GRID_COLUMNS_CLASS,
                      'border-s-2 py-2.5 text-start motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                      isActive
                        ? 'border-s-primary bg-cream-soft/85'
                        : 'border-s-transparent hover:bg-surface/80'
                    )}
                  >
                    <span
                      title={record.contractDate}
                      className="col-span-2 text-caption text-muted-foreground tabular-nums @min-[23rem]/trades:col-auto"
                    >
                      {formatShortContractDate(record.contractDate)}
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-semibold text-foreground tabular-nums">
                          {formatCompactKoreanWon(record.priceWon)}
                        </span>
                        {directDeal ? (
                          <span className="rounded bg-cream px-1.5 py-0.5 text-xs font-semibold text-sunshine-900 dark:text-primary-text">
                            직거래
                          </span>
                        ) : null}
                        {isHighest ? (
                          <span className="rounded bg-primary/10 px-1.5 py-0.5 text-xs font-semibold text-sunshine-900 dark:text-primary-text">
                            최고
                          </span>
                        ) : null}
                        {record.landLeasehold ? (
                          <span className="rounded bg-destructive/10 px-1.5 py-0.5 text-[10px] font-semibold text-destructive">
                            토지임대부
                          </span>
                        ) : null}
                      </div>
                      {isProtected && (
                        <span className="text-caption text-muted-foreground">
                          수정가 유지
                        </span>
                      )}
                      <span className="block text-caption tabular-nums @min-[23rem]/trades:hidden">
                        전용 {record.exclusiveAreaM2}㎡ · {record.floor}층
                      </span>
                      {metaParts.length > 0 ? (
                        <p className="mt-0.5 text-caption text-muted-foreground tabular-nums">
                          {metaParts.join(' · ')}
                        </p>
                      ) : null}
                    </div>

                    <span className="hidden text-end text-caption @min-[23rem]/trades:block text-muted-foreground tabular-nums">
                      {record.exclusiveAreaM2}㎡
                    </span>

                    <span className="hidden text-end text-caption @min-[23rem]/trades:block font-medium text-foreground/80 tabular-nums">
                      {record.floor}층
                    </span>

                    <span className="flex justify-end">
                      {isActive ? (
                        <CheckCircle2
                          aria-hidden="true"
                          className="size-4 text-primary"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="size-3.5 rounded-full border border-hairline-strong"
                        />
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {hasMoreTrades ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="w-full"
          onClick={onToggleShowAllTrades}
        >
          {showAllTrades ? (
            <>
              접기
              <ChevronUp aria-hidden="true" className="size-4" />
            </>
          ) : (
            <>
              더보기 ({hiddenCount}건 더)
              <ChevronDown aria-hidden="true" className="size-4" />
            </>
          )}
        </Button>
      ) : null}
    </div>
  );
}
