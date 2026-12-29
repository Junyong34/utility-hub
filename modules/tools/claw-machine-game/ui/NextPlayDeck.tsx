import Image from 'next/image';

/** 미리 넣어 둔 동전이 있으면 동전 접시 대신 나온다. */
export function NextPlayDeck({
  playsLeft,
  onStart,
}: {
  playsLeft: number;
  onStart: () => void;
}) {
  return (
    <div className="flex min-h-20 items-center justify-between gap-2 pr-1 sm:min-h-24 sm:pr-2">
      <span className="flex items-center gap-2 text-sm font-bold sm:text-base">
        <Image
          src="/images/claw-machine-game/coin.webp"
          alt=""
          width={320}
          height={320}
          unoptimized
          className="size-10 sm:size-12"
        />
        {playsLeft}판 남았어요
      </span>
      <button
        type="button"
        onClick={onStart}
        className="grid h-12 min-w-28 touch-manipulation place-items-center rounded-2xl bg-[#ffe14d] px-3 text-base font-bold shadow-[0_6px_0_#c94b00] active:translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#211712] sm:h-14 sm:min-w-36 sm:px-4 sm:text-lg"
      >
        다음 판 시작
      </button>
    </div>
  );
}
