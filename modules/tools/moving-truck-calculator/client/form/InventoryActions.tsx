import { Button } from '@/shared/ui/button';
import type { InventoryDraft } from '../../domain/types.ts';
import { countPieces, countUnmeasured } from './draft-editing.ts';
import type { EstimateInput } from './use-estimate.ts';

function describeInventory(draft: InventoryDraft): string {
  const { items, boxes } = countPieces(draft);
  const unmeasured = countUnmeasured(draft);
  const labels = items ? [`짐 ${items}개`] : [];
  if (boxes > 0) labels.push(`박스 ${boxes}개`);
  else if (draft.boxState === 'none') labels.push('잔짐 없음');
  else if (draft.rows.some(row => row.kind === 'box'))
    labels.push('박스 별도 운송');
  else labels.push('박스 미정');
  if (unmeasured) labels.push(`미측정 ${unmeasured}개 제외`);
  return labels.join(' · ');
}

interface InventoryActionsProps {
  draft: InventoryDraft;
  input: EstimateInput;
  onViewItems: () => void;
  onViewUnmeasured: () => void;
  onViewIssue: (rowId: string) => void;
  onShowResult: () => void;
}

/** 모바일 입력 화면에서는 현재 목록으로 할 수 있는 작업만 제공한다. */
export function InventoryActions({
  draft,
  input,
  onViewItems,
  onViewUnmeasured,
  onViewIssue,
  onShowResult,
}: InventoryActionsProps) {
  if (input.kind === 'invalid') {
    const first = input.issues[0];
    return (
      <Button
        type="button"
        variant="dark"
        className="min-h-12 flex-1"
        onClick={() => (first ? onViewIssue(first.rowId) : onViewItems())}
      >
        수정할 짐 보기
      </Button>
    );
  }
  return (
    <>
      {draft.rows.length > 0 ? (
        <Button
          type="button"
          variant="onCream"
          className="h-auto min-h-12 px-2"
          onClick={onViewItems}
        >
          담은 짐 보기
        </Button>
      ) : null}
      {input.kind === 'ready' ? (
        <Button
          type="button"
          variant="dark"
          className="h-auto min-h-12 min-w-0 flex-1 flex-wrap gap-x-2 gap-y-0 px-2 py-1.5 whitespace-normal"
          onClick={onShowResult}
        >
          <span className="text-caption break-keep tabular-nums">
            {describeInventory(draft)}
          </span>
          <span className="font-semibold whitespace-nowrap">결과 보기</span>
        </Button>
      ) : draft.unmeasured.length ? (
        <Button
          type="button"
          variant="dark"
          className="h-auto min-h-12 flex-1 px-2"
          onClick={onViewUnmeasured}
        >
          미측정 짐 보기
        </Button>
      ) : (
        <p className="my-auto flex-1 text-caption break-keep">
          모든 짐을 별도로 옮기도록 설정했어요.
        </p>
      )}
    </>
  );
}
