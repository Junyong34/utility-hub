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
  maxPriceWon: number | null;
  canHighlightMaxPrice: boolean;
  showAllTrades: boolean;
  hasMoreTrades: boolean;
  hiddenCount: number;
  onSelectSalePrice: (record: ApartmentSaleRecord) => void;
  onToggleShowAllTrades: () => void;
}

const GRID_COLUMNS_CLASS =
  'grid w-full grid-cols-[62px_minmax(0,1fr)_56px_34px_20px] items-center gap-x-2 px-3';

/**
 * 계약일·거래가·면적·층수 4열 고정 그리드와 행 선택 UI를 제공하는 실거래 목록.
 */
export function ApartmentTradeList({
  records,
  totalCount,
  selectedSaleId,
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
    <div className="space-y-2" data-testid="apartment-trade-list">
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
              'sticky top-0 z-10 border-b border-hairline-soft bg-surface/95 py-2 text-[11px] font-medium text-muted-foreground backdrop-blur'
            )}
          >
            <span>계약일</span>
            <span>거래가</span>
            <span className="text-right">면적</span>
            <span className="text-right">층</span>
            <span className="sr-only">선택</span>
          </div>

          <ul className="divide-y divide-hairline-soft">
            {records.map(record => {
              const isActive = selectedSaleId === record.id;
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

              const ariaLabel = `${record.contractDate} ${formatCurrencyToKoreanUnits(record.priceWon)} 전용 ${record.exclusiveAreaM2}㎡ ${record.floor}층${directDeal ? ' 직거래' : ''} ${isActive ? '적용됨' : '이 가격으로 계산'}`;

              return (
                <li key={record.id}>
                  <button
                    type="button"
                    aria-pressed={isActive}
                    aria-label={ariaLabel}
                    onClick={() => onSelectSalePrice(record)}
                    className={cn(
                      GRID_COLUMNS_CLASS,
                      'border-l-2 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                      isActive
                        ? 'border-l-primary bg-cream-soft/85'
                        : 'border-l-transparent hover:bg-surface/80'
                    )}
                  >
                    <span
                      title={record.contractDate}
                      className="text-xs text-muted-foreground tabular-nums"
                    >
                      {formatShortContractDate(record.contractDate)}
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-semibold text-foreground tabular-nums">
                          {formatCompactKoreanWon(record.priceWon)}
                        </span>
                        {directDeal ? (
                          <span className="rounded bg-cream px-1.5 py-0.5 text-[10px] font-semibold text-primary-deep">
                            직거래
                          </span>
                        ) : null}
                        {isHighest ? (
                          <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary-deep">
                            최고
                          </span>
                        ) : null}
                        {record.landLeasehold ? (
                          <span className="rounded bg-destructive/10 px-1.5 py-0.5 text-[10px] font-semibold text-destructive">
                            토지임대부
                          </span>
                        ) : null}
                      </div>
                      {metaParts.length > 0 ? (
                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground tabular-nums">
                          {metaParts.join(' · ')}
                        </p>
                      ) : null}
                    </div>

                    <span className="text-right text-xs text-muted-foreground tabular-nums">
                      {record.exclusiveAreaM2}㎡
                    </span>

                    <span className="text-right text-xs font-medium text-foreground/80 tabular-nums">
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
