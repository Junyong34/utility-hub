'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import { trackGaEvent } from '@/shared/client/analytics';
import { cn } from '@/shared/ui/class-names';
import {
  JOURNEY_STAGES,
  selectQuickStartLinks,
  type JourneyStageId,
} from '../domain/journey.ts';

import { replaceJourneyStage, useJourneyStage } from './use-journey-stage.ts';

const FIRST_STAGE_INDEX = 0;

/** 3×3 투명 WebP(`miniatures.webp`)에서 각 단계가 쓰는 대표 타일의 [열, 행] 좌표 */
const STAGE_TILES: Record<JourneyStageId, readonly [number, number]> = {
  budget: [0, 0],
  loan: [1, 0],
  contract: [0, 1],
  closing: [1, 1],
  move: [1, 2],
  after: [2, 2],
};

export interface JourneyQuickStartProps {
  /** 흰 패널 바로 아래 오른쪽에 놓는 보조 이동 버튼(예: 매매가 입력 바로가기) */
  secondaryAction?: ReactNode;
}

/** 홈 첫 화면의 매수 순서 선택기. 고른 단계의 질문과 대표 계산기를 보여주고 관련 링크를 한 줄로 잇는다. */
export function JourneyQuickStart({ secondaryAction }: JourneyQuickStartProps) {
  const { selectedIndex } = useJourneyStage(FIRST_STAGE_INDEX);
  const stage = JOURNEY_STAGES[selectedIndex];
  const [mainTool] = stage.tools;
  const extraLinks = selectQuickStartLinks(stage);
  const stageNumber = String(selectedIndex + 1).padStart(2, '0');

  const selectStage = (index: number) => {
    if (index === selectedIndex) return;
    replaceJourneyStage(index);
    trackGaEvent('home_stage_select', { stage_id: JOURNEY_STAGES[index].id });
  };

  return (
    <section aria-label="아파트 매수 과정" className="min-w-0">
      <div className="relative">
        {/* 동네 스카이라인 배경 (상단 페이드로 헤더 충돌을 줄이고 자연 비율 유지) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-8 left-1/2 z-0 w-[min(100vw,74rem)] max-w-none -translate-x-1/2 [mask-image:linear-gradient(to_bottom,transparent_0%,black_20%,black_100%)] sm:bottom-10"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/purchase-journey/neighborhood.webp"
            alt=""
            width={1272}
            height={424}
            className="h-auto w-full opacity-40 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)] sm:opacity-60 dark:opacity-15"
          />
        </div>

        <nav
          aria-label="매수 단계"
          className="@container relative z-10 px-1 pt-2 pb-1 sm:px-4 sm:pt-4"
        >
          <div className="relative grid grid-cols-6 gap-x-0 gap-y-2 @max-[20rem]:grid-cols-3 @max-[13rem]:grid-cols-2">
            {JOURNEY_STAGES.map(({ id, name }, index) => {
              const isCurrent = index === selectedIndex;
              const isFirst = index === 0;
              const isLast = index === JOURNEY_STAGES.length - 1;
              const [column, row] = STAGE_TILES[id];

              return (
                <button
                  key={id}
                  type="button"
                  aria-current={isCurrent ? 'step' : undefined}
                  onClick={() => selectStage(index)}
                  className="group relative flex min-h-11 min-w-0 cursor-pointer flex-col items-center justify-end gap-1 rounded-xl px-0.5 py-1 text-center transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
                >
                  <svg
                    aria-hidden="true"
                    viewBox={`${column} ${row} 1 1`}
                    className={cn(
                      'aspect-square w-full max-w-[4.75rem] overflow-hidden transition-all duration-200 motion-reduce:transition-none sm:max-w-[5.75rem]',
                      isCurrent
                        ? '-translate-y-1 scale-[1.06] opacity-100 saturate-100 drop-shadow-[0_8px_14px_rgba(184,67,0,0.18)]'
                        : 'opacity-90 saturate-[0.88] drop-shadow-sm group-hover:-translate-y-0.5 group-hover:opacity-100 group-hover:saturate-100'
                    )}
                  >
                    <image
                      href="/images/purchase-journey/miniatures.webp"
                      width="3"
                      height="3"
                    />
                  </svg>

                  {/* 각 버튼 내부에서 점 중앙을 관통하는 연결선 */}
                  <span
                    aria-hidden="true"
                    className="relative flex w-full items-center justify-center py-0.5"
                  >
                    {!isFirst ? (
                      <span className="pointer-events-none absolute top-1/2 right-1/2 -left-0.5 h-px -translate-y-1/2 bg-beige-deep @max-[20rem]:hidden" />
                    ) : null}
                    {!isLast ? (
                      <span className="pointer-events-none absolute top-1/2 -right-0.5 left-1/2 h-px -translate-y-1/2 bg-beige-deep @max-[20rem]:hidden" />
                    ) : null}
                    <span
                      className={cn(
                        'relative z-10 size-2.5 rounded-full border-2 transition-all duration-200 motion-reduce:transition-none sm:size-3',
                        isCurrent
                          ? 'border-primary bg-primary ring-4 ring-primary/20'
                          : 'border-beige-deep bg-canvas group-hover:border-primary-deep'
                      )}
                    />
                  </span>

                  <span
                    className={cn(
                      'text-[0.75rem] leading-tight whitespace-nowrap sm:text-sm',
                      isCurrent
                        ? 'font-bold text-primary-text'
                        : 'font-medium text-muted-foreground group-hover:text-foreground'
                    )}
                  >
                    {name}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* 단계 변경 시 화면 읽기 프로그램에 알린다. */}
      <p role="status" aria-live="polite" className="sr-only">
        {stage.name} 단계 선택됨. {stage.question.join(' ')}
      </p>

      <div className="relative z-10 mx-auto mt-2.5 max-w-3xl rounded-2xl border border-hairline bg-canvas p-4 shadow-card sm:mt-3 sm:px-6 sm:py-5">
        <div
          key={stage.id}
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
        >
          <div className="min-w-0 space-y-1 text-center sm:text-left">
            <p className="text-xs font-semibold text-primary-text tabular-nums">
              {stageNumber} · {stage.moment}
            </p>
            <h2 className="text-lg leading-tight font-bold tracking-tight break-keep text-foreground sm:text-2xl">
              {stage.question.join(' ')}
            </h2>
            <p className="hidden text-sm leading-relaxed break-keep text-muted-foreground sm:block">
              {stage.description}
            </p>
          </div>

          <Link
            href={`/tools/${mainTool.toolId}`}
            onClick={() =>
              trackGaEvent('home_hero_cta_click', {
                target_tool: mainTool.toolId,
              })
            }
            className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-full bg-primary-action px-5 text-sm font-semibold text-on-primary-action transition-colors outline-none hover:bg-primary-action-active focus-visible:ring-3 focus-visible:ring-ring/60 active:bg-primary-action-active sm:min-h-12 sm:w-auto sm:px-6"
          >
            {mainTool.actionLabel}
            <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
          </Link>
        </div>

        {extraLinks.length > 0 ? (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-hairline-soft pt-2.5 text-xs sm:justify-start sm:text-[0.8125rem]">
            <span className="font-medium text-muted-foreground">함께 보기</span>
            <ul className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 sm:justify-start">
              {extraLinks.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    prefetch={false}
                    className="inline-flex min-h-7 items-center font-semibold text-primary-text underline-offset-4 transition-colors outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring/60"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      <div className="relative z-10 mx-auto mt-3 flex max-w-3xl flex-wrap items-center justify-center gap-2.5">
        <Link
          href={`/home-buying/guide#${stage.id}`}
          prefetch={false}
          scroll={false}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-hairline bg-canvas/85 px-3.5 text-xs font-semibold text-foreground shadow-2xs transition-colors outline-none hover:border-primary/45 hover:bg-cream-soft focus-visible:ring-2 focus-visible:ring-ring/60 sm:text-sm"
        >
          매수 과정 전체 보기
          <ArrowRight
            aria-hidden="true"
            className="size-3.5 text-primary-text"
          />
        </Link>
        {secondaryAction}
      </div>
    </section>
  );
}
