'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

import { Waypoints } from 'lucide-react';

import { cn } from '@/shared/ui/class-names';
import { pageContainerClassName } from '@/shared/ui/page-container';
import {
  DEFAULT_STAGE_INDEX,
  JOURNEY_STAGES,
  findStageIndexByHash,
  type JourneyStageId,
} from '../domain/journey.ts';
import { JourneyArtwork } from '../ui/JourneyArtwork.tsx';
import {
  JOURNEY_COLUMNS_CLASS,
  JourneyStageList,
} from '../ui/JourneyStageList.tsx';

import { JourneyStageAreas } from './JourneyStageAreas.tsx';
import { StageRelationDialog } from './StageRelationDialog.tsx';
import { replaceJourneyStage, useJourneyStage } from './use-journey-stage.ts';

/** 가로형 전체 지도와 단계별 계산기 목록. 고른 단계는 주소의 앵커에만 둔다. */
export function PurchaseJourney({ breadcrumb }: { breadcrumb: ReactNode }) {
  const isPickedHere = useRef(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const relationButtonRef = useRef<HTMLButtonElement>(null);
  const [relationStageId, setRelationStageId] = useState<JourneyStageId | null>(
    null
  );
  const { hash, selectedIndex } = useJourneyStage(DEFAULT_STAGE_INDEX);

  // 좁은 화면은 고른 단계만 그려 브라우저가 앵커를 찾지 못한다. 주소로 들어왔을 때만 직접 옮긴다.
  useEffect(() => {
    if (isPickedHere.current) {
      isPickedHere.current = false;
      return;
    }
    const index = findStageIndexByHash(hash);
    if (index === null) return;
    const section = document.getElementById(JOURNEY_STAGES[index].id);
    const top = section?.getBoundingClientRect().top ?? 0;
    if (top < 0 || top > window.innerHeight / 2) section?.scrollIntoView();
  }, [hash]);

  const selectStage = (index: number) => {
    if (`#${JOURNEY_STAGES[index].id}` === hash) return;
    isPickedHere.current = true;
    replaceJourneyStage(index);
  };

  return (
    <div
      className={pageContainerClassName(
        'wide',
        'pt-3 md:pt-[clamp(0.75rem,3svh,2rem)] short-desktop:pt-1'
      )}
    >
      <noscript>
        <style>{`[data-journey-nav]{display:none!important}[data-journey-column]{display:block!important}`}</style>
      </noscript>

      {breadcrumb}
      <header className="mt-4 mb-5 lg:mt-7 lg:mb-6 short-desktop:mt-3 short-desktop:mb-3">
        <h1 className="text-[clamp(1.5rem,7.6vw,2rem)] leading-tight font-bold tracking-tight break-keep text-foreground lg:text-[2.5rem] short-desktop:text-[2rem]">
          <span className="sr-only">아파트 매수 과정: </span>
          큰돈은 보통 잔금일에 나가요
        </h1>
        <p className="mt-2 text-[0.9375rem] leading-normal break-keep text-muted-foreground lg:mt-2.5 lg:text-[1.0625rem] lg:leading-relaxed">
          여섯 단계를 한눈에 보고 필요한 계산기를 고르세요. 띠가 굵을수록 나가는
          돈이 많고, 굵기는 예시예요. 그림을 누르면 앞뒤로 맞물리는 일을 볼 수
          있어요.
        </p>
      </header>

      <div className="relative">
        <JourneyArtwork
          selectedIndex={selectedIndex}
          hoveredIndex={hoveredIndex}
        >
          <JourneyStageAreas
            onSelect={index => {
              selectStage(index);
              setRelationStageId(JOURNEY_STAGES[index].id);
            }}
            onHover={setHoveredIndex}
          />
        </JourneyArtwork>

        <nav
          data-journey-nav
          aria-label="매수 단계"
          className="@container mt-3 short-desktop:mt-1"
        >
          <div
            className={cn(
              // 글자를 키워 한 줄에 다 들어가지 않으면 두 열로 나눈다.
              'grid grid-cols-[repeat(6,auto)] gap-x-1 @max-[14.5rem]:grid-cols-2 lg:gap-x-0',
              JOURNEY_COLUMNS_CLASS
            )}
          >
            {JOURNEY_STAGES.map((stage, index) => {
              const isCurrent = index === selectedIndex;
              return (
                <button
                  key={stage.id}
                  type="button"
                  aria-current={isCurrent ? 'step' : undefined}
                  onClick={() => selectStage(index)}
                  className={cn(
                    'relative isolate min-h-11 cursor-pointer border-t-3 text-sm whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/60 lg:h-15 lg:border-0 lg:pe-2 lg:text-start lg:text-[1.0625rem] lg:leading-tight lg:font-bold',
                    index === 0 ? 'lg:ps-3.5' : 'lg:ps-6.5',
                    isCurrent
                      ? 'border-primary font-bold text-primary-text lg:text-on-primary-action'
                      : 'border-hairline font-medium text-muted-foreground lg:text-foreground'
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute inset-y-0 -z-10 hidden transition-colors duration-150 motion-reduce:transition-none lg:block',
                      index === 0
                        ? 'left-0 [clip-path:polygon(0_0,calc(100%-14px)_0,100%_50%,calc(100%-14px)_100%,0_100%)]'
                        : 'left-0.5 [clip-path:polygon(0_0,calc(100%-14px)_0,100%_50%,calc(100%-14px)_100%,0_100%,14px_50%)]',
                      index === JOURNEY_STAGES.length - 1
                        ? 'right-0'
                        : '-right-2.5',
                      isCurrent ? 'bg-primary-action' : 'bg-cream-deeper'
                    )}
                  />
                  {stage.name}
                  <span
                    className={cn(
                      'hidden text-[0.8125rem] font-medium lg:block',
                      !isCurrent && 'text-charcoal'
                    )}
                  >
                    {stage.moment}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        <button
          ref={relationButtonRef}
          type="button"
          data-journey-nav
          aria-haspopup="dialog"
          onClick={() => setRelationStageId(JOURNEY_STAGES[selectedIndex].id)}
          className="mt-3 flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-hairline-strong px-4 font-semibold text-foreground outline-none hover:border-primary-text hover:text-primary-text focus-visible:ring-3 focus-visible:ring-ring/60 lg:absolute lg:top-0 lg:right-0 lg:mt-0 lg:w-auto lg:bg-background"
        >
          <Waypoints aria-hidden="true" className="size-4.5" />
          {JOURNEY_STAGES[selectedIndex].name} 관계 보기
        </button>
      </div>
      <StageRelationDialog
        stageId={relationStageId}
        onStageChange={setRelationStageId}
        onClose={() => setRelationStageId(null)}
        onRestoreFocus={() =>
          relationButtonRef.current?.focus({ preventScroll: true })
        }
      />

      <h2 className="sr-only">단계별 계산기와 비용</h2>
      <JourneyStageList selectedIndex={selectedIndex} />
    </div>
  );
}
