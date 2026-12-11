'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { ArrowRightIcon, CalendarCheckIcon } from 'lucide-react';

import { PLANNER_STORAGE_KEY } from '@/modules/tools/move-in-planner/public';
import { StatTile } from '@/shared/ui/stat-tile';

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
 * 브라우저에 입력한 플래너가 있을 때만 보이는 "이어서 하기" 카드.
 * 저장소는 마운트 후에만 읽어 서버 렌더링 결과(카드 없음)와 어긋나지 않게 한다.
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
      aria-labelledby="planner-resume-title"
      data-testid="planner-resume-card"
      className="flex flex-col gap-4 rounded-2xl border border-primary/30 bg-cream-soft/90 p-5 shadow-subtle dark:bg-cream/35 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:px-6"
    >
      <div className="space-y-1 lg:max-w-xs">
        <p className="text-xs font-semibold text-primary-deep dark:text-primary">
          저장된 플래너
        </p>
        <h2
          id="planner-resume-title"
          className="flex items-center gap-2 text-base font-bold text-foreground sm:text-lg"
        >
          <CalendarCheckIcon
            aria-hidden="true"
            className="size-5 shrink-0 text-primary"
          />
          내 입주·이사 플래너 이어서 하기
        </h2>
        <p className="text-xs text-muted-foreground">
          이 브라우저에 기록한 잔금과 할 일을 바로 이어서 정리합니다.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-2.5 lg:max-w-md lg:flex-1">
        <StatTile
          label="잔금일"
          value={
            <span className="text-sm whitespace-nowrap sm:text-base">
              {digest.balanceDday ?? '미입력'}
            </span>
          }
          className="bg-card/95 px-2.5 py-2.5 sm:px-3"
        />
        <StatTile
          label="필요한 현금"
          value={
            <span className="text-sm whitespace-nowrap sm:text-base">
              {digest.cashNeeded}
            </span>
          }
          className="bg-card/95 px-2.5 py-2.5 sm:px-3"
        />
        <StatTile
          label="할 일"
          value={
            <span className="text-sm whitespace-nowrap sm:text-base">
              {digest.todoProgress}
            </span>
          }
          className="bg-card/95 px-2.5 py-2.5 sm:px-3"
        />
      </div>

      <Link
        href={PLANNER_PATH}
        className="group inline-flex h-10 shrink-0 items-center justify-center gap-1.5 self-start rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-deep focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none lg:self-center"
      >
        내 플래너 열기
        <ArrowRightIcon
          aria-hidden="true"
          className="size-4 transition-transform group-hover:translate-x-0.5"
        />
      </Link>
    </section>
  );
}
