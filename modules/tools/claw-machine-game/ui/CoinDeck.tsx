import Image from 'next/image';

import { COIN_AMOUNTS, affordableAmount } from '../domain/coin-wallet.ts';
import { Choices } from './Choices.tsx';

const ASSETS = '/images/claw-machine-game';
/** 접시 그림은 열 개까지 있다. 더 많으면 숫자로 알 수 있다. */
const MAX_DRAWN = 10;

/** 넣을 개수를 고르고 누르면 동전이 기계의 투입구로 들어간다. */
export function CoinDeck({
  coins,
  amount,
  isInserting,
  onAmount,
  onInsert,
}: {
  /** 접시에 남은 동전. 넣는 중인 동전은 빼고 센다. */
  coins: number;
  /** 고른 개수. 동전이 모자라면 넣을 수 있는 만큼만 보여 준다. */
  amount: number;
  isInserting: boolean;
  onAmount: (amount: number) => void;
  onInsert: () => void;
}) {
  const shown = affordableAmount(coins, amount);
  return (
    <div className="flex min-h-20 items-center justify-between gap-2 sm:min-h-24 sm:gap-3">
      <Image
        src={`${ASSETS}/coin-tray-${Math.min(MAX_DRAWN, coins)}.webp`}
        alt=""
        width={460}
        height={300}
        unoptimized
        loading="eager"
        className="h-auto w-24 min-w-0 min-[360px]:w-28 sm:w-32 [@media(orientation:landscape)_and_(max-height:520px)]:w-24"
      />
      <div className="w-40 shrink-0 min-[360px]:w-44">
        <Choices
          label="넣을 동전 수"
          hidesLabel
          disabled={isInserting}
          value={shown}
          options={COIN_AMOUNTS.map(option => ({
            value: option,
            name: `${option}개`,
            disabled: option > Math.max(1, coins),
          }))}
          onChange={onAmount}
        />
        <button
          type="button"
          disabled={isInserting || coins < 1}
          onClick={onInsert}
          className="mt-1 h-10 w-full touch-manipulation rounded-2xl bg-[#ffe14d] text-base font-bold shadow-[0_5px_0_#c94b00] active:translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#211712] min-[360px]:h-11 min-[360px]:text-lg"
        >
          {isInserting ? '넣는 중' : `동전 ${shown}개 넣기`}
        </button>
      </div>
    </div>
  );
}
