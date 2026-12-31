'use client';

import { useRef, useState, type PointerEvent } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

import { cn } from '@/shared/ui/class-names';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/shared/ui/dialog';
import { JOURNEY_STAGES, type JourneyStageId } from '../domain/journey.ts';
import { STAGE_RELATIONS } from '../domain/stage-relations.ts';
import { StageRelationDetail } from '../ui/StageRelationDetail.tsx';
import { StageRelationGraph } from '../ui/StageRelationGraph.tsx';
import { StageRelationSteps } from '../ui/StageRelationSteps.tsx';

/** 이만큼 끌어내리면 바텀시트를 닫는다. */
const DISMISS_DISTANCE = 90;

const STEP_BUTTON_CLASS =
  'inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold text-foreground transition-colors outline-none hover:bg-canvas hover:shadow-subtle focus-visible:ring-3 focus-visible:ring-ring/60';

/** 단계별로 맞물리는 일. 넓은 화면은 가운데 팝업, 좁은 화면은 바텀시트로 연다. */
export function StageRelationDialog({
  stageId,
  onStageChange,
  onClose,
  onRestoreFocus,
}: {
  /** null이면 닫혀 있다. */
  stageId: JourneyStageId | null;
  onStageChange: (stageId: JourneyStageId) => void;
  onClose: () => void;
  onRestoreFocus: () => void;
}) {
  const contentRef = useRef<HTMLDivElement>(null);
  const dragStartY = useRef<number | null>(null);

  const stageIndex = stageId
    ? JOURNEY_STAGES.findIndex(stage => stage.id === stageId)
    : -1;
  const currentStage = stageIndex >= 0 ? JOURNEY_STAGES[stageIndex] : null;

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (window.matchMedia('(min-width: 48rem)').matches) return;
    dragStartY.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (dragStartY.current === null || !contentRef.current) return;
    const distance = Math.max(0, event.clientY - dragStartY.current);
    contentRef.current.style.transform = `translateY(${distance}px)`;
  };
  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (dragStartY.current === null) return;
    const distance = event.clientY - dragStartY.current;
    dragStartY.current = null;
    if (event.type === 'pointerup' && distance > DISMISS_DISTANCE) onClose();
    else if (contentRef.current) contentRef.current.style.transform = '';
  };

  return (
    <Dialog open={stageId !== null} onOpenChange={open => !open && onClose()}>
      <DialogContent
        ref={contentRef}
        // 처음부터 닫기 버튼에 테두리가 생기지 않게 창 자체에 포커스를 둔다.
        onOpenAutoFocus={event => {
          event.preventDefault();
          contentRef.current?.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={event => {
          event.preventDefault();
          onRestoreFocus();
        }}
        className="flex max-h-[96dvh] w-[min(94vw,62rem)] flex-col gap-0 overflow-hidden rounded-2xl border-hairline bg-canvas p-0 shadow-modal max-md:inset-x-0 max-md:top-auto max-md:bottom-0 max-md:max-h-[88dvh] max-md:w-full max-md:translate-x-0 max-md:translate-y-0 max-md:rounded-b-none max-md:data-open:slide-in-from-bottom-10 max-md:data-open:zoom-in-100 motion-reduce:animate-none sm:p-0 [&>[aria-label=닫기]]:top-4 [&>[aria-label=닫기]]:right-4 [&>[aria-label=닫기]]:grid [&>[aria-label=닫기]]:size-10 [&>[aria-label=닫기]]:place-items-center [&>[aria-label=닫기]]:rounded-full [&>[aria-label=닫기]]:text-muted-foreground [&>[aria-label=닫기]]:transition-colors [&>[aria-label=닫기]]:hover:bg-surface [&>[aria-label=닫기]]:hover:text-foreground"
      >
        {stageId && currentStage ? (
          <>
            <div
              data-relation-handle
              className="shrink-0 px-5 pt-2.5 pb-3 max-md:touch-none max-md:border-b max-md:border-hairline-soft md:px-7 md:pt-5 md:pb-4"
              onPointerDown={startDrag}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
            >
              <span
                aria-hidden="true"
                className="mx-auto mb-2.5 block h-1 w-10 rounded-full bg-beige-deep md:hidden"
              />
              <span className="inline-flex items-center rounded-full border border-beige-deep/70 bg-cream-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary-text tabular-nums">
                {String(stageIndex + 1).padStart(2, '0')} · {currentStage.name}
              </span>
              <DialogTitle className="mt-1.5 pe-12 text-[1.35rem] leading-tight font-bold tracking-tight break-keep md:text-[1.5rem]">
                {STAGE_RELATIONS[stageId].title}
              </DialogTitle>
              <DialogDescription className="mt-1 pe-12 text-sm break-keep">
                항목을 누르면 왜 이어지는지 볼 수 있어요.
              </DialogDescription>
            </div>
            <StageRelationBody
              key={stageId}
              stageId={stageId}
              onStageChange={nextStageId => {
                onStageChange(nextStageId);
                // 누른 버튼이 사라져도 포커스가 창 밖으로 나가지 않게 한다.
                contentRef.current?.focus({ preventScroll: true });
              }}
            />
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function StageRelationBody({
  stageId,
  onStageChange,
}: {
  stageId: JourneyStageId;
  onStageChange: (stageId: JourneyStageId) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const relation = STAGE_RELATIONS[stageId];
  const items = [...relation.before, relation.core, ...relation.after];
  const selected = items.find(item => item.id === selectedId) ?? relation.core;
  const selectedGroupIndex = relation.before.some(
    item => item.id === selected.id
  )
    ? 0
    : relation.after.some(item => item.id === selected.id)
      ? 2
      : 1;
  const selectedGroupLabel = relation.groups[selectedGroupIndex];

  const stageIndex = JOURNEY_STAGES.findIndex(stage => stage.id === stageId);
  const previous = JOURNEY_STAGES[stageIndex - 1];
  const next = JOURNEY_STAGES[stageIndex + 1];

  return (
    <>
      <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pt-3 pb-5 md:px-7 md:pt-1">
        <div className="hidden md:block">
          <StageRelationGraph
            relation={relation}
            selectedId={selected.id}
            hoveredId={hoveredId}
            onSelect={setSelectedId}
            onHover={setHoveredId}
          />
          <div
            aria-live="polite"
            className="mt-4 min-h-28 rounded-2xl border border-hairline-soft bg-cream-soft/65 px-5 py-4 dark:bg-cream/20"
          >
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full border border-beige-deep/70 bg-canvas px-2 py-0.5 text-[11px] font-semibold text-primary-text">
                {selectedGroupLabel}
              </span>
              <h3 className="text-base font-bold text-foreground">
                {selected.name}
              </h3>
            </div>
            <StageRelationDetail
              item={selected}
              onStageSelect={onStageChange}
              layout="split"
            />
          </div>
        </div>
        <div className="md:hidden">
          <StageRelationSteps
            relation={relation}
            expandedId={selectedId}
            onToggle={id =>
              setSelectedId(current => (current === id ? null : id))
            }
            onStageSelect={onStageChange}
          />
        </div>
      </div>
      <nav
        aria-label="관계도 단계 이동"
        className="grid shrink-0 grid-cols-[1fr_auto_1fr] items-center border-t border-hairline-soft bg-surface/65 px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:px-5"
      >
        {previous ? (
          <button
            type="button"
            className={`${STEP_BUTTON_CLASS} justify-self-start`}
            onClick={() => onStageChange(previous.id)}
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            <span className="sr-only">이전 단계: </span>
            {previous.name}
          </button>
        ) : null}
        <div className="col-start-2 flex items-center gap-2.5">
          <div
            aria-hidden="true"
            className="hidden items-center gap-1.5 sm:flex"
          >
            {JOURNEY_STAGES.map((stage, index) => (
              <span
                key={stage.id}
                className={cn(
                  'h-1.5 rounded-full transition-all duration-150 motion-reduce:transition-none',
                  index === stageIndex
                    ? 'w-5 bg-primary'
                    : 'w-1.5 bg-beige-deep'
                )}
              />
            ))}
          </div>
          <span className="text-xs font-medium text-muted-foreground tabular-nums">
            {stageIndex + 1} / {JOURNEY_STAGES.length}
          </span>
        </div>
        {next ? (
          <button
            type="button"
            className={`${STEP_BUTTON_CLASS} col-start-3 justify-self-end`}
            onClick={() => onStageChange(next.id)}
          >
            <span className="sr-only">다음 단계: </span>
            {next.name}
            <ArrowRight aria-hidden="true" className="size-4" />
          </button>
        ) : null}
      </nav>
    </>
  );
}
