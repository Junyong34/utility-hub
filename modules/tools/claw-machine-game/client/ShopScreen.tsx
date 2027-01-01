'use client';

import { ChevronLeft, ChevronRight, DoorOpen } from 'lucide-react';
import Image from 'next/image';
import {
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from 'react';
import { createPortal } from 'react-dom';

import { isBroke } from '../domain/coin-wallet.ts';
import type { DollId } from '../domain/dolls.ts';
import { MACHINES, MACHINE_IDS, type MachineId } from '../domain/machines.ts';
import type { Progress } from '../domain/progress.ts';
import { canRefillNow } from '../domain/refill.ts';
import {
  FIRST_SHELF_VIEW,
  SHOP_STOPS,
  isMachine,
  neighborStop,
  type ShopStop,
} from '../domain/shop.ts';
import {
  ChangerCard,
  DollBasket,
  MachineCard,
  MusicButton,
  QuestSheet,
  ShelfButton,
  ShelfCard,
  ShelfTabs,
  ShopMap,
  WelcomeCard,
} from '../ui.ts';
import { MachineDisplay } from './game/machine-display.ts';
import { ShopTour } from './game/shop-tour.ts';
import { useFullScreen } from './game/use-full-screen.ts';
import { isKeyboardFocusedControl } from './game/use-keyboard-controls.ts';
import type { DollModels } from './scene/doll-models.ts';
import type { ShopSceneProps } from './scene/ShopScene.tsx';
import type {
  DollPlacement,
  RapierModule,
} from './simulation/claw-simulation.ts';

const EDGE_BUTTON =
  'absolute top-1/2 grid size-11 -translate-y-1/2 touch-manipulation place-items-center rounded-full bg-[#fff8e7] text-[#211712] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#c94b00] disabled:invisible';

export function ShopScreen({
  rapier,
  models,
  Scene,
  startsOutside,
  firstStop,
  isCalm,
  progress,
  wait,
  basket,
  isMuted,
  leftDolls,
  onPlay,
  onTakeRefill,
  onClearShelf,
  onQuestOpen,
  onToggleMusic,
  onUnavailable,
  onExit,
}: {
  rapier: RapierModule;
  models: DollModels;
  Scene: ComponentType<ShopSceneProps>;
  /** 문을 열고 들어오는 장면부터 보여 줄지 */
  startsOutside: boolean;
  /** 하던 기계에서 돌아왔으면 그 기계 앞에 선다. */
  firstStop: ShopStop;
  /** 움직임 줄이기를 켰는지 */
  isCalm: boolean;
  progress: Progress;
  /** 무료 동전이 나올 때까지 남은 시간. 기다리는 중이 아니면 null */
  wait: string | null;
  basket: readonly DollId[];
  isMuted: boolean;
  /** 하다가 나온 기계에 남아 있는 인형 */
  leftDolls: Readonly<Partial<Record<MachineId, readonly DollPlacement[]>>>;
  onPlay: (machine: MachineId) => void;
  onTakeRefill: () => void;
  onClearShelf: () => void;
  onQuestOpen: () => void;
  onToggleMusic: () => void;
  onUnavailable: () => void;
  onExit: () => void;
}) {
  const screenRef = useRef<HTMLDivElement>(null);
  const [stop, setStop] = useState(firstStop);
  const [isEntering, setIsEntering] = useState(startsOutside);
  const [tour] = useState(
    () =>
      new ShopTour({
        stop: firstStop,
        startsOutside,
        onStop: setStop,
        onEntered: () => setIsEntering(false),
      })
  );
  // 가게에 있는 동안에는 기계 안이 바뀌지 않는다.
  const [displays] = useState(() =>
    MACHINE_IDS.map(id => new MachineDisplay(rapier, id, isCalm, leftDolls[id]))
  );
  const { wallet, board, shelf, completions, paidCollections } = progress;
  const collected = useMemo(() => new Set(shelf), [shelf]);
  const [shelfView, setShelfView] = useState(FIRST_SHELF_VIEW);
  useFullScreen(screenRef, isEntering ? 'entering' : 'inside');

  const goTo = (next: ShopStop) => tour.goTo(next, isCalm);
  const play = (machine: MachineId) =>
    tour.approach(isCalm, () => onPlay(machine));
  /** 앞에 선 곳에서 하는 일. 옆에 있는 것을 누르면 먼저 그 앞으로 간다. */
  const act = (target: ShopStop) => {
    if (target !== stop) goTo(target);
    else if (isMachine(target)) play(target);
    else if (target === 'coins' && canRefillNow(progress)) onTakeRefill();
  };

  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (
      event.target instanceof Element &&
      event.target.closest('[role=dialog]')
    )
      return;
    if (event.code === 'ArrowLeft') goTo(neighborStop(stop, -1));
    else if (event.code === 'ArrowRight') goTo(neighborStop(stop, 1));
    else if (event.code === 'Enter' && !event.repeat) {
      if (isKeyboardFocusedControl(event.target, 'button, a')) return;
      if (isEntering) tour.skipEntrance();
      else act(stop);
    } else return;
    event.preventDefault();
  });
  useEffect(() => {
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  return createPortal(
    <div
      ref={screenRef}
      tabIndex={-1}
      data-testid="claw-shop"
      className="fixed inset-0 z-40 flex h-dvh select-none flex-col overscroll-none break-keep bg-[#2b1f2e] text-[#fffaf0] outline-none"
    >
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 px-3 sm:h-16 sm:px-4 [@media(orientation:landscape)_and_(max-height:520px)]:h-12">
        <button
          type="button"
          onClick={onExit}
          className="flex h-9 touch-manipulation items-center gap-1.5 rounded-full bg-[#fff8e7] px-3 text-sm font-bold text-[#211712] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-current sm:h-11 sm:px-4 sm:text-base"
        >
          <DoorOpen aria-hidden className="size-4 sm:size-5" />
          가게 나가기
        </button>
        <p className="flex items-center gap-1.5 font-bold">
          <Image
            src="/images/claw-machine-game/coin.webp"
            alt=""
            width={320}
            height={320}
            unoptimized
            className="size-6"
          />
          <span className="tabular-nums">동전 {wallet.coins}개</span>
        </p>
        <MusicButton isMuted={isMuted} onToggle={onToggleMusic} />
      </header>

      <div className="flex min-h-0 flex-1 flex-col [@media(orientation:landscape)_and_(max-height:520px)]:flex-row">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {stop === 'shelf' && !isEntering ? (
            <ShelfTabs
              collected={collected}
              view={shelfView}
              onView={setShelfView}
            />
          ) : null}
          <div className="relative min-h-0 flex-1">
            <Scene
              tour={tour}
              displays={displays}
              models={models}
              collected={collected}
              shelfDolls={shelfView.dollIds}
              onTapStop={act}
              onUnavailable={onUnavailable}
            />
            {isEntering ? null : (
              <>
                <div className="absolute right-2 top-2 flex flex-col items-end gap-2 sm:right-4 sm:top-4">
                  <QuestSheet
                    board={board}
                    machine={isMachine(stop) ? stop : null}
                    onOpen={onQuestOpen}
                    onGo={goTo}
                  />
                  {stop === 'shelf' ? null : (
                    <ShelfButton onClick={() => goTo('shelf')} />
                  )}
                </div>
                <button
                  type="button"
                  aria-label="왼쪽으로 가기"
                  disabled={stop === SHOP_STOPS[0]}
                  onClick={() => goTo(neighborStop(stop, -1))}
                  className={`${EDGE_BUTTON} left-2 sm:left-4`}
                >
                  <ChevronLeft aria-hidden className="size-6" />
                </button>
                <button
                  type="button"
                  aria-label="오른쪽으로 가기"
                  disabled={stop === SHOP_STOPS[SHOP_STOPS.length - 1]}
                  onClick={() => goTo(neighborStop(stop, 1))}
                  className={`${EDGE_BUTTON} right-2 sm:right-4`}
                >
                  <ChevronRight aria-hidden className="size-6" />
                </button>
              </>
            )}
          </div>
        </div>

        <div className="shrink-0 bg-[#f97449] px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-[#211712] sm:px-5 sm:pt-4 sm:pb-[max(1rem,env(safe-area-inset-bottom))] [@media(orientation:landscape)_and_(max-height:520px)]:flex [@media(orientation:landscape)_and_(max-height:520px)]:w-[324px] [@media(orientation:landscape)_and_(max-height:520px)]:flex-col [@media(orientation:landscape)_and_(max-height:520px)]:justify-center [@media(orientation:landscape)_and_(max-height:520px)]:pr-[max(0.75rem,env(safe-area-inset-right))]">
          <div className="mx-auto flex w-full max-w-md flex-col gap-3">
            {isEntering ? (
              <WelcomeCard onSkip={() => tour.skipEntrance()} />
            ) : (
              <>
                <ShopMap stop={stop} onStop={goTo} />
                {isMachine(stop) ? (
                  <MachineCard
                    machine={stop}
                    remaining={
                      leftDolls[stop]?.length ?? MACHINES[stop].defaultDollCount
                    }
                    onPlay={() => play(stop)}
                  />
                ) : stop === 'shelf' ? (
                  <ShelfCard
                    collected={collected}
                    completions={completions}
                    paidCollections={paidCollections}
                    view={shelfView}
                    onClear={onClearShelf}
                  >
                    <DollBasket dollIds={basket} />
                  </ShelfCard>
                ) : (
                  <ChangerCard
                    coins={wallet.coins}
                    isBroke={isBroke(wallet)}
                    wait={wait}
                    onTake={onTakeRefill}
                  />
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
