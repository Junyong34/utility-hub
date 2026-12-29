import Image from 'next/image';

import type { AfterSweep } from '../domain/after-sweep.ts';
import { MACHINES } from '../domain/machines.ts';

/** 인형을 다 뽑으면 빈 기계 위에 뜬다. 다음으로 넘어갈 때까지 남아 있다. */
export function SweepCard({ sweep }: { sweep: AfterSweep }) {
  return (
    <div className="flex w-full max-w-72 flex-col items-center rounded-[2rem] bg-[#ffe14d] px-5 py-6 text-center text-[#211712] ring-8 ring-[#fff8e7] motion-safe:transition motion-safe:duration-300 motion-safe:starting:scale-50 motion-safe:starting:opacity-0">
      <strong className="text-5xl font-extrabold">싹쓸이!</strong>
      <span className="mt-3 text-lg font-bold">
        {sweep.machineName}의 인형을 {sweep.plays}판 만에 다 뽑았어요
      </span>
      <span className="mt-3 flex items-center gap-2 text-xl font-bold">
        <Image
          src="/images/claw-machine-game/coin.webp"
          alt=""
          width={320}
          height={320}
          unoptimized
          className="size-9"
        />
        보너스 동전 {sweep.grant.coins}개
      </span>
    </div>
  );
}

export function SweepDeck({
  sweep,
  onNext,
}: {
  sweep: AfterSweep;
  onNext: () => void;
}) {
  const { id, name } = MACHINES[sweep.nextMachine];
  return (
    <div className="flex h-26 items-center justify-between gap-3">
      <span className="flex min-w-0 items-center gap-2 text-sm font-bold">
        <Image
          src={`/images/claw-machine-game/machines/${id}.webp`}
          alt=""
          width={300}
          height={400}
          unoptimized
          className="h-24 w-auto"
        />
        {name}
      </span>
      <button
        type="button"
        onClick={onNext}
        className="h-14 shrink-0 rounded-2xl bg-[#ffe14d] px-4 text-lg font-bold shadow-[0_6px_0_#c94b00] active:translate-y-0.5"
      >
        다음 기계로 가기
      </button>
    </div>
  );
}
