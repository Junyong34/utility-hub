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
import type { InventoryDraft } from '../../domain/types.ts';
import { getRowLabel } from '../../ui/calculator/spaces.ts';
import { hasExclusions } from './draft-editing.ts';
import { QuantityInput } from './QuantityInput.tsx';

export function ReduceSection({
  draft,
  notice,
  comparison,
  onExclude,
  onRestore,
  onApply,
}: {
  draft: InventoryDraft;
  notice: string | null;
  /** 두 안의 비교. 계산 중이거나 제외한 짐이 없으면 안내로 바뀐다. */
  comparison: ReactNode;
  onExclude: (rowId: string, quantity: number) => void;
  onRestore: () => void;
  onApply: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const applyRef = useRef<HTMLButtonElement>(null);
  const appliedRef = useRef(false);
  const rows = draft.rows.filter(row => !row.separateTransport);
  const excludedRows = rows.filter(row => draft.excludedByRowId[row.id] > 0);
  const active = hasExclusions(draft);

  return (
    <section
      aria-labelledby="moving-truck-reduce"
      className="flex min-w-0 flex-col gap-4 rounded-lg border border-hairline bg-card p-5"
    >
      <div className="flex flex-col gap-1">
        <h3
          id="moving-truck-reduce"
          ref={headingRef}
          tabIndex={-1}
          className="text-lg font-semibold outline-none"
        >
          짐 줄여 보기
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground break-keep">
          처분할 수량을 고르면 차량이 달라지는지 비교해요. 원래 목록은 그대로
          남아요.
        </p>
      </div>
      <p role="status" className="text-sm empty:hidden break-keep">
        {notice}
      </p>
      <ul className="flex flex-col divide-y divide-hairline-soft">
        {rows.map(row => (
          <li
            key={row.id}
            className="flex flex-wrap items-center justify-between gap-x-3 py-1.5"
          >
            <span className="min-w-0 flex-1 basis-32 text-sm wrap-anywhere">
              <span className="font-medium">{getRowLabel(row)}</span>{' '}
              <span className="whitespace-nowrap text-muted-foreground">
                전체 {row.quantity}개
              </span>
            </span>
            <QuantityInput
              label={`${getRowLabel(row)} 제외 수량`}
              value={draft.excludedByRowId[row.id] ?? 0}
              min={0}
              max={row.quantity}
              onCommit={quantity => onExclude(row.id, quantity)}
            />
          </li>
        ))}
      </ul>
      {comparison}
      {active ? (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => {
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
