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
    <div className="flex h-24 items-center justify-between gap-2 pr-2">
      <span className="flex items-center gap-2 font-bold">
        <Image
          src="/images/claw-machine-game/coin.webp"
          alt=""
          width={320}
          height={320}
          unoptimized
          className="size-12"
        />
        {playsLeft}판 남았어요
      </span>
      <button
        type="button"
        onClick={onStart}
        className="grid h-14 min-w-36 place-items-center rounded-2xl bg-[#ffe14d] px-4 text-lg font-bold shadow-[0_6px_0_#c94b00] active:translate-y-0.5"
      >
        다음 판 시작
      </button>
    </div>
  );
}
