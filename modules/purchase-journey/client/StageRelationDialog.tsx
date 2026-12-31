'use client';

import { useRef, useState, type PointerEvent } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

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
  'inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 font-semibold text-foreground outline-none hover:bg-cream focus-visible:ring-3 focus-visible:ring-ring/60';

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
        className="flex max-h-[96dvh] w-[min(94vw,61.25rem)] flex-col gap-0 overflow-hidden p-0 max-md:inset-x-0 max-md:top-auto max-md:bottom-0 max-md:max-h-[88dvh] max-md:w-full max-md:translate-x-0 max-md:translate-y-0 max-md:rounded-b-none max-md:data-open:slide-in-from-bottom-10 max-md:data-open:zoom-in-100 motion-reduce:animate-none sm:p-0 [&>[aria-label=닫기]]:grid [&>[aria-label=닫기]]:size-11 [&>[aria-label=닫기]]:place-items-center"
      >
        {stageId ? (
          <>
            <div
              data-relation-handle
              className="shrink-0 px-5 pt-2.5 pb-3 max-md:touch-none max-md:border-b max-md:border-hairline md:px-7 md:pt-6"
              onPointerDown={startDrag}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
            >
              <span
                aria-hidden="true"
                className="mx-auto mb-2.5 block h-1 w-10 rounded-full bg-beige-deep md:hidden"
              />
              <DialogTitle className="pe-10 text-[1.375rem] leading-tight font-bold tracking-tight break-keep md:text-[1.625rem]">
                {STAGE_RELATIONS[stageId].title}
              </DialogTitle>
              <DialogDescription className="mt-1 pe-10 text-[0.9375rem] break-keep">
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
  const relation = STAGE_RELATIONS[stageId];
  const items = [...relation.before, relation.core, ...relation.after];
  const selected = items.find(item => item.id === selectedId) ?? relation.core;

  const stageIndex = JOURNEY_STAGES.findIndex(stage => stage.id === stageId);
  const previous = JOURNEY_STAGES[stageIndex - 1];
  const next = JOURNEY_STAGES[stageIndex + 1];

  return (
    <>
      <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pt-4 pb-5 md:px-7 md:pt-2">
        <div className="hidden md:block">
          <StageRelationGraph
            relation={relation}
            selectedId={selected.id}
            onSelect={setSelectedId}
          />
          <div
            aria-live="polite"
            className="mt-4 min-h-32 border-t border-hairline pt-4"
          >
            <h3 className="mb-1 text-lg font-bold text-foreground">
              {selected.name}
            </h3>
            <StageRelationDetail
              item={selected}
              onStageSelect={onStageChange}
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
        className="grid shrink-0 grid-cols-[1fr_auto_1fr] items-center border-t border-hairline px-2.5 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] md:px-4.5"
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
        <span className="col-start-2 text-sm text-muted-foreground">
          {stageIndex + 1} / {JOURNEY_STAGES.length}
        </span>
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
