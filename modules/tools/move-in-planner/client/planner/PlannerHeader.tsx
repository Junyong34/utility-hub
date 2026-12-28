'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeftIcon, HouseIcon, PrinterIcon, XIcon } from 'lucide-react';

import { Breadcrumb } from '@/shared/ui/breadcrumb';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import { StatusBadge } from '@/shared/ui/status-badge';
import {
  PLANNER_BASE_PATH,
  PLANNER_PRINT_ITEM,
  PLANNER_SCREEN_TITLES,
  type PlannerNavItem,
} from '../../ui/planner/navigation';
import { PlannerMenu } from './PlannerMenu';
import { usePlanner } from './PlannerProvider';

const FALLBACK_BACK_PATH = '/moving';

/**
 * 플래너 화면 헤더.
 * 모바일에서는 사이트 로고 헤더를 대신해 홈·뒤로가기·제목·인쇄·⋮ 메뉴가 상단에 고정되고,
 * PC에서는 브레드크럼·좌측 정렬 제목·데이터 관리 컨트롤로 표시한다.
 */
export function PlannerHeader({
  activeId,
}: {
  activeId: PlannerNavItem['id'];
}) {
  const router = useRouter();
  const { status, notice, setNotice } = usePlanner();
  const isPrintActive = activeId === 'print';

  const goBack = () => {
    if (window.history.length > 1) router.back();
    else router.push(FALLBACK_BACK_PATH);
  };

  const breadcrumbItems =
    activeId === 'overview'
      ? [
          { name: '이사 준비', url: FALLBACK_BACK_PATH },
          { name: PLANNER_SCREEN_TITLES.overview },
        ]
      : [
          { name: '이사 준비', url: FALLBACK_BACK_PATH },
          { name: PLANNER_SCREEN_TITLES.overview, url: PLANNER_BASE_PATH },
          { name: PLANNER_SCREEN_TITLES[activeId] },
        ];

  return (
    <header className="sticky top-0 z-40 -mx-4 mb-3 border-b border-hairline-soft bg-canvas/95 px-2 pt-[env(safe-area-inset-top)] backdrop-blur sm:-mx-6 sm:px-4 md:static md:mx-0 md:mb-2 md:border-b-0 md:bg-transparent md:px-0 md:pt-0 md:backdrop-blur-none print:hidden">
      <div className="mb-1.5 hidden md:block">
        <Breadcrumb items={breadcrumbItems} />
      </div>
      <div className="flex h-14 items-center gap-1 md:h-auto md:flex-wrap md:justify-between md:gap-x-4 md:gap-y-2">
        <div className="flex shrink-0 items-center md:hidden">
          <Button asChild variant="ghost" size="icon-lg">
            <Link href="/" aria-label="홈으로 이동">
              <HouseIcon aria-hidden="true" className="size-5" />
            </Link>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            onClick={goBack}
            aria-label="뒤로 가기"
          >
            <ArrowLeftIcon aria-hidden="true" className="size-5" />
          </Button>
        </div>
        <h1 className="min-w-0 flex-1 truncate pl-1 text-lg font-bold tracking-tight md:overflow-visible md:pl-0 md:text-clip md:whitespace-normal md:text-3xl">
          {PLANNER_SCREEN_TITLES[activeId]}
        </h1>
        <div className="flex shrink-0 items-center">
          <Button
            asChild
            variant="ghost"
            size="icon-lg"
            className={cn(
              'md:hidden',
              isPrintActive && 'bg-cream-soft text-primary-text'
            )}
          >
            <Link
              href={PLANNER_PRINT_ITEM.href}
              aria-label="인쇄"
              aria-current={isPrintActive ? 'page' : undefined}
            >
              <PrinterIcon aria-hidden="true" className="size-5" />
            </Link>
          </Button>
          {status === 'ready' ? <PlannerMenu /> : null}
        </div>
      </div>
      {notice ? (
        <div
          role="status"
          className="mx-2 mb-3 flex items-start justify-between gap-3 rounded-lg border border-hairline bg-cream-soft px-4 py-3 text-sm md:mx-0 md:mt-3 md:mb-1"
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
    </header>
  );
}
