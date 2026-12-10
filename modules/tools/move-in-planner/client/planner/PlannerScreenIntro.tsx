'use client';

import { useMemo, type ReactNode } from 'react';

import { buildTimeline, calculateDday, getNextEntry } from '../../public';
import { PlannerStatusStrip } from '../../ui/planner/PlannerStatusStrip';
import { usePlanner } from './PlannerProvider';

/** 화면 설명·주요 동작·D-day 요약. 제목(h1)은 PlannerHeader가 그린다. */
export function PlannerScreenIntro({
  description,
  actions,
}: {
  description?: ReactNode;
  actions?: ReactNode;
}) {
  const { state, today } = usePlanner();
  const strip = useMemo(() => {
    const next = getNextEntry(buildTimeline(state), today);
    return {
      balanceDday: calculateDday(state.basics.balanceDate, today),
      moveInDday: calculateDday(state.basics.moveInDate, today),
      next: next ? { title: next.title, startDate: next.startDate } : null,
    };
  }, [state, today]);

  return (
    <div className="mb-4 flex flex-col gap-3 print:hidden">
      <div className="flex flex-wrap items-end justify-between gap-3">
        {description ? (
          <p className="min-w-0 text-sm text-muted-foreground">{description}</p>
        ) : null}
        {actions ? <div className="flex shrink-0 gap-2">{actions}</div> : null}
      </div>
      <PlannerStatusStrip {...strip} />
    </div>
  );
}
