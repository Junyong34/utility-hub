import { Check } from 'lucide-react';
import type { ReactNode } from 'react';

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog';

import { DOLL_IDS, type DollId } from '../domain/dolls.ts';
import { MACHINES, type MachineId } from '../domain/machines.ts';
import { COLLECTION_COINS, SHELF_COINS } from '../domain/progress.ts';
import { REFILL_COINS } from '../domain/refill.ts';
import {
  SHELF_VIEWS,
  SHOP_STOPS,
  countCollected,
  isMachine,
  type Collection,
  type ShopStop,
} from '../domain/shop.ts';

export function stopName(stop: ShopStop): string {
  if (isMachine(stop)) return MACHINES[stop].name;
  return stop === 'shelf' ? '내 진열장' : '동전교환기';
}

/** 가게에 무엇이 있는지 한 줄로 보여 주고, 누르면 그 앞으로 간다. */
export function ShopMap({
  stop,
  onStop,
}: {
  stop: ShopStop;
  onStop: (stop: ShopStop) => void;
}) {
  return (
    <nav
      aria-label="가게 안내도"
      className="relative -mx-3 overflow-x-auto px-3 [scrollbar-width:none] sm:-mx-5 sm:px-5"
    >
      <ul className="flex w-max gap-1.5">
        {SHOP_STOPS.map(id => (
          <li key={id}>
            <button
              // 옆으로 걸으면 안내도도 따라 움직인다.
              ref={button => {
                if (button && id === stop)
                  button.parentElement?.parentElement?.parentElement?.scrollTo({
                    left:
                      button.offsetLeft -
                      (button.offsetParent?.clientWidth ?? 0) / 2 +
                      button.offsetWidth / 2,
                  });
              }}
              type="button"
              aria-current={id === stop ? 'true' : undefined}
              onClick={() => onStop(id)}
              className="h-9 touch-manipulation whitespace-nowrap rounded-full bg-[#ffe3ad] px-3 text-sm font-bold aria-[current]:bg-[#211712] aria-[current]:text-[#fffaf0] focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-[#211712] sm:h-11 sm:px-4 sm:text-base"
            >
              {stopName(id)}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const MAIN_BUTTON =
  'h-13 w-full touch-manipulation rounded-2xl bg-[#ffe14d] px-4 text-lg font-bold shadow-[0_6px_0_#c94b00] active:translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#211712] sm:h-14';

function StopCard({
  title,
  detail,
  children,
}: {
  title: string;
  detail: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-34 flex-col justify-between gap-3 pb-1.5 sm:min-h-38">
      <div aria-live="polite">
        <strong className="block text-xl font-extrabold sm:text-2xl">
          {title}
        </strong>
        <span className="font-bold">{detail}</span>
      </div>
      {children}
    </div>
  );
}

export function MachineCard({
  machine,
  remaining,
  onPlay,
}: {
  machine: MachineId;
  /** 안에 남은 인형 수. 0이면 다 뽑은 기계다. */
  remaining: number;
  onPlay: () => void;
}) {
  const { name, summary } = MACHINES[machine];
  const isSwept = remaining === 0;
  return (
    <StopCard
      title={name}
      detail={
        isSwept
          ? '싹쓸이한 기계예요. 인형을 새로 채워 드려요'
          : `${summary}, 남은 인형 ${remaining}개`
      }
    >
      <button type="button" onClick={onPlay} className={MAIN_BUTTON}>
        {isSwept ? '새로 채워서 하기' : '이 기계로 하기'}
      </button>
    </StopCard>
  );
}

/** 고른 묶음에 무엇이 남았는지 알려 준다. */
function describeView(
  view: Collection,
  collected: ReadonlySet<DollId>,
  paidCollections: readonly string[]
): string {
  const left = view.dollIds.length - countCollected(view, collected);
  if (view.id === 'all')
    return left === 0
      ? '진열장을 다 채웠어요!'
      : `${left}종을 더 모으면 동전 ${SHELF_COINS}개`;
  if (left === 0) return `${view.name}, 다 모았어요!`;
  return paidCollections.includes(view.id)
    ? `${view.name}, ${left}종 남음`
    : `${view.name}, ${left}종을 더 모으면 동전 ${COLLECTION_COINS}개`;
}

export function ShelfCard({
  collected,
  completions,
  paidCollections,
  view,
  onView,
  onClear,
  children,
}: {
  collected: ReadonlySet<DollId>;
  /** 진열장을 다 채운 횟수 */
  completions: number;
  paidCollections: readonly string[];
  /** 진열장에 보이는 묶음 */
  view: Collection;
  onView: (view: Collection) => void;
  onClear: () => void;
  /** 뽑은 인형을 종류별로 펼쳐 보는 버튼 */
  children: ReactNode;
}) {
  return (
    <StopCard
      title={`${DOLL_IDS.length}종 중 ${collected.size}종 모음${completions > 0 ? `, ${completions}번 완성` : ''}`}
      detail={describeView(view, collected, paidCollections)}
    >
      <div
        role="group"
        aria-label="진열장에서 볼 묶음"
        className="relative -mx-3 flex gap-1.5 overflow-x-auto px-3 py-1 [scrollbar-width:none] sm:-mx-5 sm:px-5"
      >
        {SHELF_VIEWS.map(option => {
          const count = countCollected(option, collected);
          const isFull = count === option.dollIds.length;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={option.id === view.id}
              onClick={() => onView(option)}
              className="flex h-10 shrink-0 touch-manipulation items-center gap-1 whitespace-nowrap rounded-full bg-[#fff8e7] px-3 text-sm font-bold aria-pressed:bg-[#211712] aria-pressed:text-[#fffaf0] focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-[#211712] sm:h-11 sm:px-4 sm:text-base"
            >
              {isFull ? (
                <Check
                  aria-label="완성"
                  className="size-4 rounded-full bg-[#1f7a4d] p-0.5 text-white"
                  strokeWidth={4}
                />
              ) : null}
              {option.name}
              <span className="tabular-nums">
                {count}/{option.dollIds.length}
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex gap-2">
        <div className="min-w-0 flex-1">{children}</div>
        <ClearShelfDialog count={collected.size} onClear={onClear} />
      </div>
    </StopCard>
  );
}

function ClearShelfDialog({
  count,
  onClear,
}: {
  count: number;
  onClear: () => void;
}) {
  return (
    <Dialog>
      <DialogTrigger
        disabled={count === 0}
        className="h-11 shrink-0 touch-manipulation rounded-2xl bg-[#fff8e7] px-3 text-sm font-bold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#211712] disabled:opacity-50 sm:h-13 sm:px-4 sm:text-base [@media(orientation:landscape)_and_(max-height:520px)]:h-10"
      >
        진열장 비우기
      </DialogTrigger>
      <DialogContent className="max-w-sm break-keep border-0 bg-[#fff8e7] text-[#211712]">
        <DialogTitle className="text-2xl font-bold">
          진열장을 비울까요?
        </DialogTitle>
        <DialogDescription className="text-base text-[#5c4a40]">
          모은 인형 {count}종이 사라져요. 되돌릴 수 없어요. 동전과 퀘스트는
          그대로 남아요.
        </DialogDescription>
        <div className="grid grid-cols-2 gap-2">
          <DialogClose className="h-13 rounded-2xl bg-[#ffe3ad] font-bold">
            그만두기
          </DialogClose>
          <DialogClose
            onClick={onClear}
            className="h-13 rounded-2xl bg-[#b3261e] font-bold text-white"
          >
            비우기
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ChangerCard({
  coins,
  isBroke,
  wait,
  onTake,
}: {
  coins: number;
  /** 동전이 하나도 없는지 */
  isBroke: boolean;
  /** 무료 동전이 나올 때까지 남은 시간. 바로 받을 수 있으면 null */
  wait: string | null;
  onTake: () => void;
}) {
  const detail = !isBroke
    ? `동전이 ${coins}개 남아 있어요. 다 쓰면 여기서 무료로 받을 수 있어요`
    : wait === null
      ? '동전을 다 썼네요. 여기서 무료로 받아 가세요'
      : `${wait} 뒤에 동전 ${REFILL_COINS}개가 나와요`;
  return (
    <StopCard title="동전교환기" detail={detail}>
      {isBroke && wait === null ? (
        <button type="button" onClick={onTake} className={MAIN_BUTTON}>
          동전 {REFILL_COINS}개 받기
        </button>
      ) : null}
    </StopCard>
  );
}

/** 문을 열고 걸어 들어가는 동안 조작판 자리에 나온다. */
export function WelcomeCard({ onSkip }: { onSkip: () => void }) {
  return (
    <div className="flex min-h-44 flex-col items-center justify-center gap-3 text-center sm:min-h-52">
      <strong className="text-2xl font-extrabold">어서 오세요!</strong>
      <button
        type="button"
        onClick={onSkip}
        className="h-11 touch-manipulation px-4 font-bold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-[#211712]"
      >
        바로 들어가기
      </button>
    </div>
  );
}
