import { ArrowRight, RefreshCw } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import { formatCompactKoreanWon } from '../domain/price-summary.ts';

export interface ApartmentCalculationBarProps {
  visible: boolean;
  hiddenForKeyboard: boolean;
  isLoadingDetail: boolean;
  detailError: string | null;
  hasComplexId: boolean;
  hasArea: boolean;
  hasPrice: boolean;
  hasViewedPreCalcNotice?: boolean;
  requiredCashWon: number | null;
  monthlyPaymentWon: number | null;
  onRetryDetail: () => void;
  onEnterDirectInput: () => void;
  onFocusMissingArea: () => void;
  onFocusMissingPrice: () => void;
  onScrollToNoticeAndConfirm?: () => void;
  onGoToReport: () => void;
}

export function ApartmentCalculationBar({
  visible,
  hiddenForKeyboard,
  isLoadingDetail,
  detailError,
  hasComplexId,
  hasArea,
  hasPrice,
  requiredCashWon,
  monthlyPaymentWon,
  onRetryDetail,
  onEnterDirectInput,
  onFocusMissingArea,
  onFocusMissingPrice,
  onGoToReport,
}: ApartmentCalculationBarProps) {
  if (!visible) {
    return null;
  }

  return (
    <div
      data-testid="explore-calculation-bar"
      className={cn(
        '@container/dock fixed inset-x-0 bottom-0 z-40 border-t border-hairline-strong bg-ink dark:bg-surface-code px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] text-on-dark shadow-modal lg:static lg:z-auto lg:shrink-0 lg:px-5 lg:py-3',
        hiddenForKeyboard ? 'hidden lg:block' : 'block'
      )}
    >
      <div className="mx-auto flex max-w-[760px] flex-wrap items-center justify-between gap-2 break-keep [overflow-wrap:anywhere]">
        {isLoadingDetail ? (
          <p className="text-sm font-medium text-on-dark-muted">
            단지 상세 정보를 불러오고 있습니다…
          </p>
        ) : detailError ? (
          <>
            <span className="min-w-0 text-sm font-medium text-cream">
              상세 정보를 불러오지 못했습니다.
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {hasComplexId ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="border-hairline-strong bg-canvas text-foreground hover:bg-surface"
                  onClick={onRetryDetail}
                >
                  <RefreshCw aria-hidden="true" className="size-3.5" />
                  다시 불러오기
                </Button>
              ) : null}
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={onEnterDirectInput}
              >
                직접 입력
              </Button>
            </div>
          </>
        ) : !hasArea ? (
          <>
            <span className="min-w-0 flex-1 basis-28 text-xs text-on-dark-muted sm:text-sm">
              전용면적을 입력하면 필요 현금을 계산할 수 있습니다.
            </span>
            <Button
              type="button"
              size="default"
              variant="cream"
              className="h-auto min-h-10 max-w-full whitespace-normal"
              onClick={onFocusMissingArea}
            >
              전용면적 입력하기
            </Button>
          </>
        ) : !hasPrice ? (
          <>
            <span className="min-w-0 flex-1 basis-28 text-xs text-on-dark-muted sm:text-sm">
              매수 희망 가격을 입력하면 필요 현금을 계산할 수 있습니다.
            </span>
            <Button
              type="button"
              size="default"
              variant="cream"
              className="h-auto min-h-10 max-w-full whitespace-normal"
              onClick={onFocusMissingPrice}
            >
              매수 희망가 입력하기
            </Button>
          </>
        ) : (
          <>
            <div className="min-w-0 flex-1 basis-32 @max-[20rem]/dock:flex @max-[20rem]/dock:flex-wrap @max-[20rem]/dock:justify-between">
              <p className="text-caption text-on-dark-muted">
                필요 현금 · 월 원리금
              </p>
              <p className="text-caption font-bold text-on-dark tabular-nums @min-[24rem]/dock:text-base">
                {requiredCashWon !== null
                  ? `약 ${formatCompactKoreanWon(requiredCashWon)}`
                  : '-'}
                <span className="font-normal text-on-dark-muted"> · 월 </span>
                {monthlyPaymentWon !== null
                  ? formatCompactKoreanWon(monthlyPaymentWon)
                  : '0원'}
              </p>
            </div>
            <Button
              type="button"
              size="default"
              onClick={onGoToReport}
              className="h-auto min-h-10 w-full max-w-full whitespace-normal @min-[20rem]/dock:w-auto bg-primary-deep px-3 font-semibold text-canvas hover:bg-sunshine-900 dark:bg-primary dark:text-on-primary"
            >
              내 자금으로 분석하기
              <ArrowRight aria-hidden="true" className="size-4" />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
