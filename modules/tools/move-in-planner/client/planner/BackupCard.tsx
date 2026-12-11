'use client';

import { DownloadIcon } from 'lucide-react';

import { Button } from '@/shared/ui/button';
import { downloadPlannerBackup } from './backup';
import { usePlanner } from './PlannerProvider';

/** 이 기기에만 저장된다는 안내와 백업 내보내기 바로가기 */
export function BackupCard() {
  const { state, lastSavedAt } = usePlanner();

  return (
    <section
      aria-labelledby="planner-backup-title"
      className="flex flex-col gap-3 rounded-lg border border-dashed border-hairline-strong bg-surface px-4 py-4 sm:flex-row sm:items-center sm:justify-between print:hidden"
    >
      <div className="min-w-0">
        <h2 id="planner-backup-title" className="text-sm font-semibold">
          이 기기에만 저장돼요.
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          서버에는 저장하지 않아요. 다른 기기로 옮기거나 초기화하기 전에 백업
          파일로 내보내 두세요.
        </p>
        {lastSavedAt ? (
          <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
            마지막 저장 {lastSavedAt}
          </p>
        ) : null}
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="self-start bg-card sm:self-center"
        onClick={() => downloadPlannerBackup(state)}
      >
        <DownloadIcon aria-hidden="true" />
        백업 내보내기
      </Button>
    </section>
  );
}
