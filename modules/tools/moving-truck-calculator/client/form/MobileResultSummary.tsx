import type { RefObject } from 'react';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import { StatusBadge } from '@/shared/ui/status-badge';
import type { MobileSummaryView } from '../../ui/calculator/result-view.ts';
import { viewedArea } from '../../ui/calculator/screen-targets.ts';
import type { EstimateState } from './use-estimate.ts';

/** 1280px 미만에서 적재함 위에 두는 핵심 요약. */
export function MobileResultSummary({
  hidden,
  headingRef,
  summary,
  stale,
  status,
  onShowInput,
  onEnterBoxes,
  onViewConditions,
  onRetry,
}: {
  /** 휴대폰에서 짐을 고르는 동안 숨긴다. */
  hidden: boolean;
  headingRef: RefObject<HTMLHeadingElement | null>;
  summary: MobileSummaryView | null;
  /** 새 결과를 기다리며 직전 결과를 보여 주는 중이다. */
  stale: boolean;
  status: EstimateState['status'];
  onShowInput: () => void;
  onEnterBoxes: () => void;
  onViewConditions: () => void;
  onRetry: () => void;
}) {
  return (
    <div
      {...viewedArea('result')}
      data-testid="mobile-result-summary"
      className={cn(
        'flex min-w-0 flex-col gap-3 xl:hidden',
        hidden && 'max-lg:hidden'
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 lg:hidden">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="scroll-mt-24 text-heading-5 font-semibold outline-none"
        >
          적재 결과
        </h2>
        <Button
          type="button"
          variant="outline"
          className="h-11 px-3"
          onClick={onShowInput}
        >
          짐 선택으로 돌아가기
        </Button>
      </div>
      <div className="flex flex-col gap-2 rounded-lg border border-beige-deep bg-cream-soft p-4 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between lg:gap-x-4 lg:gap-y-2">
        {summary ? (
          <>
            <div className="flex min-w-0 flex-1 flex-col gap-1 tabular-nums">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone={summary.tone}>{summary.badge}</StatusBadge>
                {stale ? (
                  <span className="text-xs font-medium text-muted-foreground">
                    직전 계산 결과예요
                  </span>
                ) : null}
              </div>
              <p className="text-lg font-semibold leading-snug break-keep">
                {summary.headline}
              </p>
              {summary.boxLine ? (
                <p className="text-body-sm break-keep">{summary.boxLine}</p>
              ) : null}
              {summary.conservativeLine ? (
                <p className="text-sm font-medium break-keep">
                  {summary.conservativeLine}
                </p>
              ) : null}
              {summary.unmeasuredLine ? (
                <p className="text-sm text-muted-foreground break-keep">
                  {summary.unmeasuredLine}
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              {summary.boxLine && !stale ? (
                <Button
                  type="button"
                  variant="cream"
                  className="h-11 px-3"
                  onClick={onEnterBoxes}
                >
                  잔짐 박스 입력
                </Button>
              ) : null}
              <Button
                type="button"
                variant="onCream"
                disabled={status !== 'done'}
                className="h-11 px-3"
                onClick={onViewConditions}
              >
                조건 보기
              </Button>
            </div>
          </>
        ) : status === 'calculating' ? (
          <p className="text-sm font-medium break-keep">
            차량을 비교하고 있어요. 잠시만 기다려 주세요.
          </p>
        ) : status === 'error' ? (
          <>
            <p className="text-sm font-medium break-keep">
              계산을 마치지 못했어요. 담은 짐은 그대로예요.
            </p>
            <Button type="button" size="lg" variant="onCream" onClick={onRetry}>
              다시 계산
            </Button>
          </>
        ) : null}
      </div>
    </div>
  );
}
