import Image from 'next/image';

import { REFILL_COINS } from '../domain/refill.ts';

/** 동전을 다 쓰면 동전 접시 자리에 나온다. 처음 한 번은 바로 받고, 그다음부터는 기다린다. */
export function RefillDeck({
  wait,
  onTake,
  onShelf,
}: {
  /** 남은 시간. 기다리지 않고 받을 수 있으면 null */
  wait: string | null;
  onTake: () => void;
  /** 기다리는 동안 진열장을 구경하러 간다. */
  onShelf: () => void;
}) {
  return (
    <div className="flex min-h-20 items-center justify-between gap-2 sm:min-h-24 sm:gap-3">
      <span className="w-24 shrink-0 text-center text-xs font-bold sm:w-28 sm:text-sm">
        <Image
          src="/images/claw-machine-game/coin-tray-0.webp"
          alt=""
          width={460}
          height={300}
          unoptimized
          className="h-auto w-full"
        />
        동전을 다 썼어요
      </span>
      <div className="min-w-0 flex-1 text-center">
        {wait === null ? null : (
          <p role="timer" className="mb-1.5 text-base font-bold sm:text-lg">
            <span className="text-2xl font-extrabold tabular-nums">{wait}</span>{' '}
            뒤 동전 {REFILL_COINS}개
          </p>
        )}
        <button
          type="button"
          onClick={wait === null ? onTake : onShelf}
          className="h-11 w-full touch-manipulation rounded-2xl bg-[#ffe14d] px-3 text-base font-bold shadow-[0_5px_0_#c94b00] active:translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#211712] sm:h-13 sm:text-lg"
        >
          {wait === null ? `동전 ${REFILL_COINS}개 받기` : '진열장 구경하기'}
        </button>
      </div>
    </div>
  );
}
