import { useRef, useState, type ReactNode } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/ui/alert-dialog';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import type { InventoryDraft, PlanId } from '../../domain/types.ts';
import type { PlanComparison } from '../../ui/calculator/result-view.ts';
import { getRowLabel } from '../../ui/calculator/spaces.ts';
import {
  countReduceFilterRows,
  filterReduceRows,
  hasExclusions,
  type ReduceFilter,
} from './draft-editing.ts';
import { QuantityInput } from './QuantityInput.tsx';

const FILTER_LABELS: readonly { value: ReduceFilter; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'disposal', label: '폐기 예정' },
  { value: 'separate', label: '별도 운송' },
];

export function ReduceSection({
  draft,
  notice,
  activePlanId,
  comparisonData,
  isCalculating,
  comparison,
  onSelectPlan,
  onExclude,
  onExcludeDisposal,
  onIncludeSeparate,
  onRestore,
  onApply,
}: {
  draft: InventoryDraft;
  notice: string | null;
  activePlanId: PlanId;
  comparisonData: PlanComparison | null;
  isCalculating: boolean;
  /** 두 안의 비교 표. 계산 중이거나 제외한 짐이 없으면 안내로 바뀐다. */
  comparison: ReactNode;
  onSelectPlan: (planId: PlanId) => void;
  onExclude: (rowId: string, quantity: number) => void;
  onExcludeDisposal: () => void;
  onIncludeSeparate: (rowId: string) => void;
  onRestore: () => void;
  onApply: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [filter, setFilter] = useState<ReduceFilter>('all');
  const headingRef = useRef<HTMLHeadingElement>(null);
  const applyRef = useRef<HTMLButtonElement>(null);
  const appliedRef = useRef(false);
  const counts = countReduceFilterRows(draft.rows);
  const visibleRows = filterReduceRows(draft.rows, filter);
  const disposalRows = draft.rows.filter(
    row => Boolean(row.disposalPlanned) && !row.separateTransport
  );
  const allDisposalExcluded =
    disposalRows.length > 0 &&
    disposalRows.every(
      row => (draft.excludedByRowId[row.id] ?? 0) >= row.quantity
    );
  const excludedRows = draft.rows.filter(
    row => !row.separateTransport && draft.excludedByRowId[row.id] > 0
  );
  const active = hasExclusions(draft);

  return (
    <section
      aria-labelledby="moving-truck-reduce"
      className="flex min-w-0 flex-col gap-3 rounded-lg border border-hairline bg-card p-4"
    >
      <div className="flex flex-col gap-1">
        <h3
          id="moving-truck-reduce"
          ref={headingRef}
          tabIndex={-1}
          className="scroll-mt-24 text-base font-semibold outline-none"
        >
          짐 줄여 보기
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground break-keep">
          처분할 수량을 고르거나 폐기 예정·별도 운송 표시로 걸러 비교해요. 원래
          목록은 그대로 남아요.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <div
          role="group"
          aria-label="짐 줄여 보기 필터"
          className="flex flex-wrap items-center gap-1.5"
        >
          {FILTER_LABELS.map(option => {
            const selected = filter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => setFilter(option.value)}
                className={cn(
                  'min-h-11 cursor-pointer rounded-full border px-3 text-caption font-medium tabular-nums transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  selected
                    ? 'border-primary bg-cream font-semibold text-primary-deep dark:bg-primary/15 dark:text-primary'
                    : 'border-hairline bg-canvas text-muted-foreground hover:text-foreground'
                )}
              >
                {option.label} ({counts[option.value]})
              </button>
            );
          })}
        </div>
        {counts.disposal > 0 && filter !== 'separate' ? (
          <Button
            type="button"
            variant="cream"
            disabled={allDisposalExcluded}
            className="h-11"
            onClick={onExcludeDisposal}
          >
            폐기 예정 모두 빼 보기
          </Button>
        ) : null}
      </div>
      <p role="status" className="text-sm empty:hidden break-keep">
        {notice}
      </p>
      {active ? (
        <div
          data-testid="reduce-inline-summary"
          className="flex flex-col gap-2 rounded-lg border border-hairline-strong bg-surface p-3 text-sm"
        >
          {comparisonData ? (
            <>
              <p className="font-semibold tabular-nums break-keep">
                {comparisonData.volumeRange}
              </p>
              <p className="break-keep">{comparisonData.summary}</p>
            </>
          ) : isCalculating ? (
            <p className="text-muted-foreground break-keep">
              줄인 목록을 다시 계산하고 있어요.
            </p>
          ) : null}
          {activePlanId === 'reduced' ? (
            <p className="text-xs text-muted-foreground">
              지금 줄인 목록을 보고 있어요.
            </p>
          ) : null}
          <Button
            type="button"
            variant="onCream"
            className="h-11 self-start"
            onClick={() =>
              onSelectPlan(activePlanId === 'reduced' ? 'original' : 'reduced')
            }
          >
            {activePlanId === 'reduced' ? '원래 목록 보기' : '줄인 목록 보기'}
          </Button>
        </div>
      ) : null}
      {visibleRows.length === 0 ? (
        <p className="rounded-lg bg-surface p-3 text-sm text-muted-foreground break-keep">
          {filter === 'disposal'
            ? '폐기 예정으로 표시한 짐이 아직 없어요. 담은 짐 카드에서 ‘폐기 예정’을 눌러 표시할 수 있어요.'
            : filter === 'separate'
              ? '별도 운송으로 표시한 짐이 아직 없어요. 담은 짐 카드에서 ‘별도 운송’을 눌러 표시할 수 있어요.'
              : '아직 담은 짐이 없어요.'}
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-hairline-soft">
          {visibleRows.map(row => (
            <li
              key={row.id}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-1.5"
            >
              <span className="min-w-0 flex-1 basis-32 text-sm wrap-anywhere">
                <span className="font-medium">{getRowLabel(row)}</span>{' '}
                <span className="whitespace-nowrap text-muted-foreground">
                  전체 {row.quantity}개
                </span>
                {row.disposalPlanned && !row.separateTransport ? (
                  <span className="ms-1.5 inline-flex items-center rounded-full border border-primary/40 bg-cream px-2 py-0.5 text-micro font-semibold text-primary-deep dark:bg-primary/15 dark:text-primary">
                    폐기 예정
                  </span>
                ) : null}
                {row.separateTransport ? (
                  <span className="ms-1.5 inline-flex items-center rounded-full border border-hairline-strong bg-surface px-2 py-0.5 text-micro font-medium text-muted-foreground">
                    별도 운송
                  </span>
                ) : null}
              </span>
              {row.separateTransport ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-caption text-muted-foreground">
                    트럭 계산에서 빠짐
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11"
                    aria-label={`${getRowLabel(row)} 트럭에 포함`}
                    onClick={() => onIncludeSeparate(row.id)}
                  >
                    트럭에 포함
                  </Button>
                </div>
              ) : (
                <QuantityInput
                  label={`${getRowLabel(row)} 제외 수량`}
                  value={draft.excludedByRowId[row.id] ?? 0}
                  min={0}
                  max={row.quantity}
                  onCommit={quantity => onExclude(row.id, quantity)}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {comparison}
      {active ? (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => {
              onSelectPlan('original');
              onRestore();
              headingRef.current?.focus();
            }}
          >
            원래대로
          </Button>
          <Button
            ref={applyRef}
            type="button"
            variant="cream"
            size="lg"
            onClick={() => {
              appliedRef.current = false;
              setConfirming(true);
            }}
          >
            제외 적용
          </Button>
        </div>
      ) : null}

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent
          onCloseAutoFocus={event => {
            event.preventDefault();
            (appliedRef.current ? headingRef : applyRef).current?.focus();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>목록에서 이 짐을 뺄까요?</AlertDialogTitle>
            <AlertDialogDescription>
              원래 목록의 수량이 바뀌고 비교안은 끝나요.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <ul className="flex max-h-[40dvh] flex-col gap-2 overflow-y-auto text-sm">
            {excludedRows.map(row => {
              const excluded = draft.excludedByRowId[row.id];
              return (
                <li key={row.id} className="flex justify-between gap-3">
                  <span className="min-w-0 wrap-anywhere">
                    {getRowLabel(row)}
                  </span>
                  <span className="shrink-0 font-medium tabular-nums">
                    {row.quantity}개 → {row.quantity - excluded}개
                  </span>
                </li>
              );
            })}
          </ul>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">취소</AlertDialogCancel>
            <AlertDialogAction
              className="h-11"
              variant="destructive"
              onClick={() => {
                appliedRef.current = true;
                onApply();
              }}
            >
              목록에서 빼기
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
