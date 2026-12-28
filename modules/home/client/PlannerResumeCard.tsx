'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { ArrowRightIcon, CalendarCheckIcon } from 'lucide-react';

import { PLANNER_STORAGE_KEY } from '@/modules/tools/move-in-planner/public';

import {
  digestSavedPlanner,
  type SavedPlannerDigest,
} from '../domain/saved-planner.ts';

const PLANNER_PATH = '/tools/move-in-planner';

function readSavedPlanner(): SavedPlannerDigest | null {
  try {
    return digestSavedPlanner(
      window.localStorage.getItem(PLANNER_STORAGE_KEY),
      format(new Date(), 'yyyy-MM-dd')
    );
  } catch {
    return null;
  }
}

/**
 * 브라우저에 입력한 플래너가 있을 때만 최상단에 보이는 한 줄 "이어서 하기" 요약 바.
 * 저장소는 마운트 후에만 읽어 서버 렌더링 결과(표시 없음)와 어긋나지 않게 한다.
 */
export function PlannerResumeCard() {
  const [digest, setDigest] = useState<SavedPlannerDigest | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 저장소는 마운트 후에만 읽는다
    setDigest(readSavedPlanner());
  }, []);

  if (!digest) return null;

  return (
    <section
      aria-label="내 입주·이사 플래너 이어서 하기"
      data-testid="planner-resume-card"
      className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 rounded-xl border border-primary/30 bg-cream-soft/90 px-3.5 py-2 shadow-subtle dark:bg-cream/35 sm:px-4 sm:py-2"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
        <span className="inline-flex items-center gap-1.5 font-bold text-foreground">
          <CalendarCheckIcon
            aria-hidden="true"
            className="size-4 shrink-0 text-primary"
          />
          내 플래너
        </span>
        <span aria-hidden="true" className="text-hairline-strong">
          ·
        </span>
        {digest.balanceDday ? (
          <>
            <span className="font-semibold text-primary-deep tabular-nums dark:text-primary">
              잔금 {digest.balanceDday}
            </span>
            <span className="hidden text-muted-foreground tabular-nums sm:inline">
              · 할 일 {digest.todoProgress}
            </span>
          </>
        ) : (
          <span className="font-medium text-foreground tabular-nums">
            할 일 {digest.todoProgress}
          </span>
        )}
      </div>

      <Link
        href={PLANNER_PATH}
        className="group inline-flex h-8 shrink-0 items-center justify-center gap-1 rounded-md bg-primary-action px-3 text-xs font-semibold text-on-primary-action transition-colors hover:bg-primary-action-active focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none sm:h-9 sm:px-3.5 sm:text-sm"
      >
        이어서 하기
        <ArrowRightIcon
          aria-hidden="true"
          className="size-3.5 transition-transform group-hover:translate-x-0.5"
        />
      </Link>
    </section>
  );
}
