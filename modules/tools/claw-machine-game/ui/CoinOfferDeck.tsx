import Image from 'next/image';

import type { CoinOffer } from '../domain/coin-offer.ts';

/** 동전을 다 쓰면 동전 접시 자리에 나온다. 무엇을 줄지는 CoinOffer가 정한다. */
export function CoinOfferDeck({
  offer: { message, action },
  onAccept,
}: {
  offer: CoinOffer;
  onAccept: () => void;
}) {
  return (
    <div className="flex min-h-20 items-center justify-between gap-2 sm:min-h-24 sm:gap-3">
      <span className="w-24 text-center text-xs font-bold sm:w-28 sm:text-sm">
        <Image
          src="/images/claw-machine-game/coin-tray-0.webp"
          alt=""
          width={460}
          height={300}
          unoptimized
          className="h-auto w-full"
        />
        {message}
      </span>
      <button
        type="button"
        onClick={onAccept}
        className="h-12 min-w-0 flex-1 touch-manipulation rounded-2xl bg-[#ffe14d] px-3 text-base font-bold shadow-[0_6px_0_#c94b00] active:translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#211712] sm:h-14 sm:text-lg"
      >
        {action}
      </button>
    </div>
  );
}
