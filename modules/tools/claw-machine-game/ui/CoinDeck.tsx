import Image from 'next/image';

const ASSETS = '/images/claw-machine-game';
/** 접시 그림은 열 개까지 있다. 더 많으면 숫자로 알 수 있다. */
const MAX_DRAWN = 10;

/** 쌓인 동전을 누르면 하나가 기계의 투입구로 들어간다. */
export function CoinDeck({
  coins,
  isInserting,
  onInsert,
}: {
  /** 접시에 남은 동전. 넣는 중인 동전은 빼고 센다. */
  coins: number;
  isInserting: boolean;
  onInsert: () => void;
}) {
  return (
    <button
      type="button"
      disabled={isInserting || coins < 1}
      onClick={onInsert}
      className="flex h-24 w-full items-center justify-between gap-2 rounded-2xl pr-2 text-left active:translate-y-0.5"
    >
      <Image
        src={`${ASSETS}/coin-tray-${Math.min(MAX_DRAWN, coins)}.webp`}
        alt=""
        width={460}
        height={300}
        unoptimized
        loading="eager"
        className="h-auto w-36"
      />
      <span className="grid h-14 min-w-32 place-items-center rounded-2xl bg-[#fff8e7] px-4 text-lg font-bold shadow-[0_6px_0_#c94b00]">
        {isInserting ? '넣는 중' : '동전 넣기'}
      </span>
    </button>
  );
}
