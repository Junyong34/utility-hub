'use client';

import { usePlanner } from './PlannerProvider';

/** 이 기기에만 저장된다는 안내. 백업·불러오기는 헤더의 ⋯ 메뉴에서 한다. */
export function BackupCard() {
  const { lastSavedAt } = usePlanner();

  return (
    <section
      aria-labelledby="planner-backup-title"
      className="rounded-lg border border-dashed border-hairline-strong bg-surface px-4 py-4 print:hidden"
    >
      <h2 id="planner-backup-title" className="text-sm font-semibold">
        이 기기에만 저장돼요.
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        서버에는 저장하지 않아요. 다른 기기로 옮기거나 백업하려면 오른쪽 위 ⋯
        메뉴에서 파일로 내보내세요.
      </p>
      {lastSavedAt ? (
        <p className="mt-2 text-xs text-muted-foreground tabular-nums">
          마지막 저장 {lastSavedAt}
        </p>
      ) : null}
    </section>
  );
}
