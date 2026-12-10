'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeftIcon, XIcon } from 'lucide-react';

import { Button } from '@/shared/ui/button';
import { StatusBadge } from '@/shared/ui/status-badge';
import {
  PLANNER_SCREEN_TITLES,
  type PlannerNavItem,
} from '../../ui/planner/navigation';
import { PlannerMenu } from './PlannerMenu';
import { usePlanner } from './PlannerProvider';

const FALLBACK_BACK_PATH = '/moving';

/**
 * 플래너 화면 헤더: 뒤로가기 · 화면 제목 · ⋯ 메뉴.
 * 모바일에서는 사이트 로고 헤더를 대신해 위에 붙어 있고, PC에서는 본문 맨 위에 놓인다.
 */
export function PlannerHeader({
  activeId,
}: {
  activeId: PlannerNavItem['id'];
}) {
  const router = useRouter();
  const { status, notice, setNotice } = usePlanner();

  const goBack = () => {
    if (window.history.length > 1) router.back();
    else router.push(FALLBACK_BACK_PATH);
  };

  return (
    <div className="sticky top-0 z-40 -mx-4 mb-4 border-b border-hairline-soft bg-canvas/95 px-2 pt-[env(safe-area-inset-top)] backdrop-blur sm:-mx-6 sm:px-4 md:static md:mx-0 md:border-b-0 md:bg-transparent md:px-0 md:backdrop-blur-none print:hidden">
      <div className="flex h-14 items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          onClick={goBack}
          aria-label="뒤로 가기"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-5" />
        </Button>
        <h1 className="min-w-0 flex-1 truncate text-lg font-bold tracking-tight md:text-3xl">
          {PLANNER_SCREEN_TITLES[activeId]}
        </h1>
        {status === 'ready' ? <PlannerMenu /> : null}
      </div>
      {notice ? (
        <div
          role="status"
          className="mx-2 mb-3 flex items-start justify-between gap-3 rounded-lg border border-hairline bg-cream-soft px-4 py-3 text-sm md:mx-0"
        >
          <span className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2">
            <StatusBadge tone={notice.tone}>
              {notice.tone === 'ok' ? '완료' : '확인 필요'}
            </StatusBadge>
            {notice.message}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="알림 닫기"
            className="shrink-0 rounded-sm text-muted-foreground hover:text-foreground"
          >
            <XIcon aria-hidden="true" className="size-4" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
