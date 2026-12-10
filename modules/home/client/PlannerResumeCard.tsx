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
      className="space-y-3 rounded-lg border border-primary/30 bg-primary/5 px-4 py-4"
    >
      <h2
        id="planner-resume-title"
        className="flex items-center gap-2 text-base font-bold"
      >
        <CalendarCheckIcon aria-hidden="true" className="size-5 text-primary" />
        내 입주·이사 플래너 이어서 하기
      </h2>
      <div className="grid grid-cols-3 gap-2">
        <StatTile
          label="잔금일"
          value={
            <span className="text-base">{digest.balanceDday ?? '미입력'}</span>
          }
        />
        <StatTile
          label="필요한 현금"
          value={
            <span className="text-base break-keep">{digest.cashNeeded}</span>
          }
        />
        <StatTile
          label="할 일"
          value={<span className="text-base">{digest.todoProgress}</span>}
        />
      </div>
      <Link
        href={PLANNER_PATH}
        className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
      >
        내 플래너 열기
        <ArrowRightIcon aria-hidden="true" className="size-4" />
      </Link>
    </section>
  );
}
