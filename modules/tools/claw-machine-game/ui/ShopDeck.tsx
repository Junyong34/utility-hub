import type { ReactNode } from 'react';

import { DOLL_IDS, type DollId } from '../domain/dolls.ts';
import { MACHINES, type MachineId } from '../domain/machines.ts';
import {
  SHOP_STOPS,
  countCollections,
  isMachine,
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

export function ShelfCard({
  collected,
  children,
}: {
  collected: ReadonlySet<DollId>;
  /** 뽑은 인형을 종류별로 펼쳐 보는 버튼 */
  children: ReactNode;
}) {
  return (
    <StopCard
      title={`${DOLL_IDS.length}종 중 ${collected.size}종 모음`}
      detail={
        collected.size === DOLL_IDS.length
          ? '진열장을 다 채웠어요!'
          : countCollections(collected)
              .map(({ name, count, total }) => `${name} ${count}/${total}`)
              .join(', ')
      }
    >
      {children}
    </StopCard>
  );
}

export function ChangerCard({
  coins,
  offerAction,
  onAccept,
}: {
  coins: number;
  /** 지금 동전을 받을 수 있으면 버튼에 적을 말 */
  offerAction: string | null;
  onAccept: () => void;
}) {
  return (
    <StopCard
      title="동전교환기"
      detail={
        offerAction
          ? '동전을 다 썼네요. 여기서 무료로 받아 가세요'
          : `동전이 ${coins}개 남아 있어요. 다 쓰면 여기서 무료로 받을 수 있어요`
      }
    >
      {offerAction ? (
        <button type="button" onClick={onAccept} className={MAIN_BUTTON}>
          {offerAction}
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
