'use client';

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
  type TouchEvent,
} from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from 'lucide-react';

import { trackGaEvent } from '@/shared/client/analytics';
import { cn } from '@/shared/ui/class-names';
import {
  JOURNEY_STAGES,
  findStageIndexByHash,
  selectQuickStartLinks,
  stepJourneyStageIndex,
  type JourneyStageId,
} from '../domain/journey.ts';

import { replaceJourneyStage, useJourneyStage } from './use-journey-stage.ts';

const FIRST_STAGE_INDEX = 0;
const AUTO_ADVANCE_MS = 4800;
const SWIPE_THRESHOLD_PX = 44;

/** 3×3 투명 WebP(`miniatures.webp`)에서 각 단계가 쓰는 대표 타일의 [열, 행] 좌표 */
const STAGE_TILES: Record<JourneyStageId, readonly [number, number]> = {
  budget: [0, 0],
  loan: [1, 0],
  contract: [0, 1],
  closing: [1, 1],
  move: [1, 2],
  after: [2, 2],
};

function subscribeReducedMotion(callback: () => void) {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}

function getReducedMotionSnapshot() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );
}

function subscribeDocumentHidden(callback: () => void) {
  document.addEventListener('visibilitychange', callback);
  return () => document.removeEventListener('visibilitychange', callback);
}

function useDocumentHidden() {
  return useSyncExternalStore(
    subscribeDocumentHidden,
    () => document.hidden,
    () => false
  );
}

export interface JourneyQuickStartProps {
  /** 흰 패널 바로 아래 오른쪽에 놓는 보조 이동 버튼(예: 매매가 입력 바로가기) */
  secondaryAction?: ReactNode;
}

/** 홈 첫 화면의 매수 순서 선택기. 자동 순차 미리보기, 재생/중지·이전/다음 컨트롤, 카드 스와이프를 제공한다. */
export function JourneyQuickStart({ secondaryAction }: JourneyQuickStartProps) {
  const { hash } = useJourneyStage(FIRST_STAGE_INDEX);
  const hashIndex = findStageIndexByHash(hash);
  const prefersReducedMotion = usePrefersReducedMotion();
  const isTabHidden = useDocumentHidden();

  const [preview, setPreview] = useState<{
    index: number;
    baseHash: string;
  } | null>(null);
  const [isUserPaused, setIsUserPaused] = useState(false);
  const [userExplicitPlay, setUserExplicitPlay] = useState(false);
  const [isHoverPaused, setIsHoverPaused] = useState(false);
  const [isFocusPaused, setIsFocusPaused] = useState(false);
  const [isSwiping, setIsSwiping] = useState(false);
  const [cycleKey, setCycleKey] = useState(0);
  const [lastChangeSource, setLastChangeSource] = useState<'auto' | 'user'>(
    'auto'
  );

  const remainingMsRef = useRef(AUTO_ADVANCE_MS);
  const prevHashRef = useRef(hash);
  const touchRef = useRef<{
    x: number;
    y: number;
    axis: 'x' | 'y' | null;
  } | null>(null);

  const previewIndex =
    preview && preview.baseHash === hash ? preview.index : null;
  const displayedIndex = previewIndex ?? hashIndex ?? FIRST_STAGE_INDEX;

  const isAutoEnabled = userExplicitPlay
    ? !isUserPaused
    : !isUserPaused && hashIndex === null && !prefersReducedMotion;
  const isAutoActive =
    isAutoEnabled &&
    !isHoverPaused &&
    !isFocusPaused &&
    !isTabHidden &&
    !isSwiping;

  useEffect(() => {
    if (prevHashRef.current !== hash) {
      prevHashRef.current = hash;
      remainingMsRef.current = AUTO_ADVANCE_MS;
    }

    if (!isAutoActive) return;

    const startedAt = Date.now();
    let fired = false;
    const baseHash = hash;

    const timerId = window.setTimeout(() => {
      fired = true;
      remainingMsRef.current = AUTO_ADVANCE_MS;
      setLastChangeSource('auto');
      setPreview(prev => {
        const current =
          prev && prev.baseHash === baseHash
            ? prev.index
            : (hashIndex ?? FIRST_STAGE_INDEX);
        return { index: stepJourneyStageIndex(current, 1), baseHash };
      });
    }, remainingMsRef.current);

    return () => {
      window.clearTimeout(timerId);
      if (!fired) {
        remainingMsRef.current = Math.max(
          250,
          remainingMsRef.current - (Date.now() - startedAt)
        );
      }
    };
  }, [isAutoActive, displayedIndex, cycleKey, hash, hashIndex]);

  const stage = JOURNEY_STAGES[displayedIndex];
  const [mainTool] = stage.tools;
  const extraLinks = selectQuickStartLinks(stage);
  const stageNumber = String(displayedIndex + 1).padStart(2, '0');

  const selectStageByUser = (index: number) => {
    const previousIndex = displayedIndex;
    setIsUserPaused(true);
    setUserExplicitPlay(false);
    setPreview(null);
    setLastChangeSource('user');
    remainingMsRef.current = AUTO_ADVANCE_MS;

    if (index !== previousIndex || hashIndex !== index) {
      replaceJourneyStage(index);
    }
    if (index !== previousIndex) {
      trackGaEvent('home_stage_select', {
        stage_id: JOURNEY_STAGES[index].id,
      });
    }
  };

  const stepStageByUser = (delta: -1 | 1) => {
    selectStageByUser(stepJourneyStageIndex(displayedIndex, delta));
  };

  const toggleAutoPlay = () => {
    remainingMsRef.current = AUTO_ADVANCE_MS;
    if (isAutoEnabled) {
      setIsUserPaused(true);
      setUserExplicitPlay(false);
      setPreview({ index: displayedIndex, baseHash: hash });
      return;
    }

    setIsUserPaused(false);
    setUserExplicitPlay(true);
    setIsHoverPaused(false);
    setIsFocusPaused(false);
    setPreview({ index: displayedIndex, baseHash: hash });
    setCycleKey(k => k + 1);
  };

  const commitCurrentStageOnNavigate = () => {
    if (hashIndex !== displayedIndex) {
      replaceJourneyStage(displayedIndex);
    }
  };

  const handleMouseEnter = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === 'mouse') {
      setIsHoverPaused(true);
    }
  };

  const handleMouseLeave = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === 'mouse') {
      setIsHoverPaused(false);
    }
  };

  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsFocusPaused(false);
    }
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    if (event.touches.length !== 1) return;
    const touch = event.touches[0];
    touchRef.current = { x: touch.clientX, y: touch.clientY, axis: null };
  };

  const handleTouchMove = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchRef.current;
    if (!start || event.touches.length !== 1) return;
    const touch = event.touches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    if (start.axis === null && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
      if (Math.abs(dx) > Math.abs(dy) * 1.2) {
        start.axis = 'x';
        setIsSwiping(true);
      } else {
        start.axis = 'y';
      }
    }
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchRef.current;
    touchRef.current = null;
    setIsSwiping(false);

    if (!start || start.axis !== 'x' || event.changedTouches.length !== 1) {
      return;
    }

    const dx = event.changedTouches[0].clientX - start.x;
    if (Math.abs(dx) >= SWIPE_THRESHOLD_PX) {
      stepStageByUser(dx < 0 ? 1 : -1);
    }
  };

  const handleTouchCancel = () => {
    touchRef.current = null;
    setIsSwiping(false);
  };

  const progressStyle = {
    '--journey-duration': `${AUTO_ADVANCE_MS}ms`,
    animationPlayState: isAutoActive ? 'running' : 'paused',
  } as CSSProperties;

  return (
    <section
      aria-label="아파트 매수 과정"
      className="min-w-0"
      onPointerEnter={handleMouseEnter}
      onPointerLeave={handleMouseLeave}
      onFocus={() => setIsFocusPaused(true)}
      onBlur={handleBlur}
    >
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
          className="@container relative z-10 rounded-2xl border border-hairline bg-canvas/85 px-1 pt-2 pb-2 shadow-card backdrop-blur-sm sm:px-4 sm:pt-4 sm:pb-3"
        >
          <div className="relative grid grid-cols-6 gap-x-0 gap-y-2 @max-[20rem]:grid-cols-3 @max-[13rem]:grid-cols-2">
            {JOURNEY_STAGES.map(({ id, name }, index) => {
              const isCurrent = index === displayedIndex;
              const isFirst = index === 0;
              const isLast = index === JOURNEY_STAGES.length - 1;
              const [column, row] = STAGE_TILES[id];

              return (
                <button
                  key={id}
                  type="button"
                  aria-current={isCurrent ? 'step' : undefined}
                  onClick={() => selectStageByUser(index)}
                  onPointerEnter={handleMouseEnter}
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

      {/* 사용자 조작 시에만 화면 읽기 프로그램에 알린다. */}
      <p
        role="status"
        aria-live={lastChangeSource === 'user' ? 'polite' : 'off'}
        className="sr-only"
      >
        {stage.name} 단계 선택됨. {stage.question.join(' ')}
      </p>

      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        className="relative z-10 mx-auto mt-2 max-w-3xl touch-pan-y overflow-hidden rounded-2xl border border-hairline bg-canvas shadow-card sm:mt-3"
      >
        {isAutoEnabled ? (
          <div aria-hidden="true" className="h-[2.5px] w-full bg-cream-soft">
            <div
              key={`${displayedIndex}-${cycleKey}`}
              className="animate-journey-progress h-full w-full origin-left bg-primary/65"
              style={progressStyle}
            />
          </div>
        ) : null}

        <div className="p-3.5 sm:px-6 sm:py-5">
          <div className="mb-1.5 flex items-center justify-between gap-2 sm:mb-2">
            <p className="text-xs font-semibold text-primary-text tabular-nums">
              {stageNumber} · {stage.moment}
            </p>

            <div
              role="group"
              aria-label="매수 단계 전환"
              className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-hairline-soft bg-cream-soft/80 p-0.5"
            >
              <button
                type="button"
                aria-label="이전 단계"
                onClick={() => stepStageByUser(-1)}
                className="inline-flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-canvas hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                <ChevronLeft aria-hidden="true" className="size-3.5" />
              </button>
              <button
                type="button"
                aria-label={isAutoEnabled ? '자동 전환 중지' : '자동 전환 재생'}
                onClick={toggleAutoPlay}
                className="inline-flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-canvas hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                {isAutoEnabled ? (
                  <Pause aria-hidden="true" className="size-3.5" />
                ) : (
                  <Play aria-hidden="true" className="size-3.5" />
                )}
              </button>
              <button
                type="button"
                aria-label="다음 단계"
                onClick={() => stepStageByUser(1)}
                className="inline-flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-canvas hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                <ChevronRight aria-hidden="true" className="size-3.5" />
              </button>
            </div>
          </div>

          <div
            key={stage.id}
            className="animate-journey-stage-enter flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
          >
            <div className="min-w-0 space-y-1 text-left">
              <h2 className="text-lg leading-tight font-bold tracking-tight break-keep text-foreground sm:text-2xl">
                {stage.question.join(' ')}
              </h2>
              <p className="hidden text-sm leading-relaxed break-keep text-muted-foreground sm:block">
                {stage.description}
              </p>
            </div>

            <Link
              href={`/tools/${mainTool.toolId}`}
              onPointerEnter={handleMouseEnter}
              onClick={() => {
                commitCurrentStageOnNavigate();
                trackGaEvent('home_hero_cta_click', {
                  target_tool: mainTool.toolId,
                });
              }}
              className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-full bg-primary-action px-5 text-sm font-semibold text-on-primary-action transition-colors outline-none hover:bg-primary-action-active focus-visible:ring-3 focus-visible:ring-ring/60 active:bg-primary-action-active sm:min-h-12 sm:w-auto sm:px-6"
            >
              {mainTool.actionLabel}
              <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
            </Link>
          </div>

          {extraLinks.length > 0 ? (
            <div className="mt-3 flex flex-wrap items-center justify-start gap-x-3 gap-y-1 border-t border-hairline-soft pt-2.5 text-xs sm:text-[0.8125rem]">
              <span className="font-medium text-muted-foreground">
                함께 보기
              </span>
              <ul className="flex flex-wrap items-center justify-start gap-x-3 gap-y-1">
                {extraLinks.map(({ href, label }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      prefetch={false}
                      onPointerEnter={handleMouseEnter}
                      onClick={commitCurrentStageOnNavigate}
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
      </div>

      <div className="relative z-10 mx-auto mt-3 flex max-w-3xl flex-wrap items-center justify-center gap-2.5">
        <Link
          href={`/home-buying/guide#${stage.id}`}
          prefetch={false}
          scroll={false}
          onPointerEnter={handleMouseEnter}
          onClick={commitCurrentStageOnNavigate}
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
