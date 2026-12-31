'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import { trackGaEvent } from '@/shared/client/analytics';
import { cn } from '@/shared/ui/class-names';
import { JOURNEY_STAGES, selectQuickStartLinks } from '../domain/journey.ts';
import { JourneyArtwork } from '../ui/JourneyArtwork.tsx';
import { JOURNEY_COLUMNS_CLASS } from '../ui/JourneyStageList.tsx';

import { JourneyStageAreas } from './JourneyStageAreas.tsx';
import { replaceJourneyStage, useJourneyStage } from './use-journey-stage.ts';

const FIRST_STAGE_INDEX = 0;

/** 홈 첫 화면의 축약판. 고른 단계의 질문과 대표 계산기 하나를 보여주고 나머지는 전체 과정으로 잇는다. */
export function JourneyQuickStart() {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const { selectedIndex } = useJourneyStage(FIRST_STAGE_INDEX);
  const stage = JOURNEY_STAGES[selectedIndex];
  const [mainTool] = stage.tools;

  const selectStage = (index: number) => {
    if (index === selectedIndex) return;
    replaceJourneyStage(index);
    trackGaEvent('home_stage_select', { stage_id: JOURNEY_STAGES[index].id });
  };

  return (
    <section aria-label="아파트 매수 과정" className="min-w-0">
      <JourneyArtwork
        compact
        selectedIndex={selectedIndex}
        hoveredIndex={hoveredIndex}
      >
        <JourneyStageAreas onSelect={selectStage} onHover={setHoveredIndex} />
      </JourneyArtwork>

      <nav aria-label="매수 단계" className="@container mt-2">
        <div
          className={cn(
            // 글자를 키워 한 줄에 다 들어가지 않으면 두 열로 나눈다.
            'grid grid-cols-[repeat(6,auto)] gap-x-1 @max-[14.5rem]:grid-cols-2',
            JOURNEY_COLUMNS_CLASS
          )}
        >
          {JOURNEY_STAGES.map(({ id, name }, index) => {
            const isCurrent = index === selectedIndex;
            return (
              <button
                key={id}
                type="button"
                aria-current={isCurrent ? 'step' : undefined}
                onClick={() => selectStage(index)}
                className={cn(
                  'min-h-11 cursor-pointer border-t-3 text-sm whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/60 lg:text-base',
                  isCurrent
                    ? 'border-primary font-bold text-primary-text'
                    : 'border-hairline font-medium text-muted-foreground hover:border-primary-text hover:text-foreground'
                )}
              >
                {name}
              </button>
            );
          })}
        </div>
      </nav>

      <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:mt-5">
        <h2 className="text-xl leading-tight font-bold tracking-tight break-keep text-foreground lg:text-2xl">
          {stage.question.join(' ')}
        </h2>
        <Link
          href={`/tools/${mainTool.toolId}`}
          onClick={() =>
            trackGaEvent('home_hero_cta_click', {
              target_tool: mainTool.toolId,
            })
          }
          className="flex min-h-12 shrink-0 items-center justify-between gap-3 rounded-lg bg-primary-action px-4 font-semibold text-on-primary-action outline-none focus-visible:ring-3 focus-visible:ring-ring/60 active:bg-primary-action-active"
        >
          {mainTool.actionLabel}
          <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      </div>
      <p className="mt-2 hidden leading-relaxed break-keep text-muted-foreground lg:block">
        {stage.description}
      </p>
      <ul className="mt-1 flex flex-wrap gap-x-5 text-sm font-semibold lg:mt-2">
        {selectQuickStartLinks(stage).map(({ href, label }) => (
          <li key={href}>
            <QuickLink href={href}>{label}</QuickLink>
          </li>
        ))}
        <li className="ml-auto">
          <QuickLink href={`/home-buying/guide#${stage.id}`}>
            전체 과정 보기
          </QuickLink>
        </li>
      </ul>
    </section>
  );
}

function QuickLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="inline-flex min-h-11 items-center text-primary-text underline underline-offset-4 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60"
    >
      {children}
    </Link>
  );
}
