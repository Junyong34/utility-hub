import { Button } from '@/shared/ui/button';
import type { InventoryRow } from '../../domain/types.ts';
import type { RestoreNotice } from './use-inventory-draft.ts';

/** 저장한 목록을 그대로 되살리지 못했을 때의 안내. */
export function RestoreMessage({
  notice,
  rows,
  onDismiss,
}: {
  notice: RestoreNotice;
  rows: InventoryRow[];
  onDismiss: () => void;
}) {
  const names =
    notice.kind === 'data-changed'
      ? rows
          .filter(row => notice.rowIds.includes(row.id))
          .map(row => row.name)
          .join(', ')
      : '';
  const text = {
    corrupt:
      '이 탭에 저장한 짐 목록을 읽지 못해 빈 목록으로 시작했어요. 다른 계산기 입력은 그대로예요.',
    'unsupported-version':
      '저장한 짐 목록의 형식이 달라 불러오지 못했어요. 다른 계산기 입력은 그대로예요.',
    'data-changed': `예시 규격이 바뀌었어요. 저장한 크기는 그대로 두었으니 확인해 주세요: ${names}`,
  }[notice.kind];
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-hairline-strong bg-surface px-4 py-3 text-sm"
    >
      <p className="min-w-0 flex-1 basis-60 leading-relaxed break-keep">
        {text}
      </p>
      <Button
        type="button"
        variant="ghost"
        className="h-11"
        onClick={onDismiss}
      >
        확인했어요
      </Button>
    </div>
  );
}
