'use client';

import { useMemo, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';

import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';
import { addDaysToKey, buildTimeline, getUpcomingEntries } from '../../public';
import { PlannerSideMenu } from '../../ui/planner/PlannerSideMenu';
import { PlannerTabBar } from '../../ui/planner/PlannerTabBar';
import { resolvePlannerNavId } from '../../ui/planner/navigation';
import { PlannerHeader } from './PlannerHeader';
import { usePlanner } from './PlannerProvider';

function LoadingState() {
  return (
    <div aria-busy="true" aria-live="polite" className="flex flex-col gap-4">
      <span className="sr-only">플래너를 불러오는 중</span>
      <div className="h-8 w-48 animate-pulse rounded-md bg-surface" />
      <div className="h-32 animate-pulse rounded-lg bg-surface" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-20 animate-pulse rounded-lg bg-surface" />
        <div className="h-20 animate-pulse rounded-lg bg-surface" />
      </div>
    </div>
  );
}

export function PlannerShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? '';
  const activeId = resolvePlannerNavId(pathname);
  const { status, state, today } = usePlanner();

  const weekEventCount = useMemo(() => {
    if (status !== 'ready' || !today) return 0;
    const weekEnd = addDaysToKey(today, 6);
    return getUpcomingEntries(
      buildTimeline(state).filter(
        entry => entry.source === 'user' && !entry.done
      ),
      today
    ).filter(entry => entry.startDate <= weekEnd).length;
  }, [state, status, today]);

  return (
    <PaperPageShell
      variant="calm"
      className="pb-28 md:pt-24 md:pb-16 xl:pt-28 print:p-0"
    >
      <div
        className={pageContainerClassName(
          'wide',
          'flex gap-8 print:max-w-none print:px-0'
        )}
      >
        <PlannerSideMenu
          activeId={activeId}
          unitLabel={state.basics.unitLabel}
          badges={{ schedule: weekEventCount }}
        />
        <div className="min-w-0 flex-1">
          <PlannerHeader activeId={activeId} />
          {status === 'loading' ? <LoadingState /> : children}
        </div>
      </div>
      <PlannerTabBar
        activeId={activeId}
        badges={{ schedule: weekEventCount }}
      />
    </PaperPageShell>
  );
}
