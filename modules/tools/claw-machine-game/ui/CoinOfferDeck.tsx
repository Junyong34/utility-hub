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
    <div className="flex h-26 items-center justify-between gap-3">
      <span className="w-28 text-center text-sm font-bold">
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
        className="h-14 min-w-0 flex-1 rounded-2xl bg-[#ffe14d] px-3 text-lg font-bold shadow-[0_6px_0_#c94b00] active:translate-y-0.5"
      >
        {action}
      </button>
    </div>
  );
}
