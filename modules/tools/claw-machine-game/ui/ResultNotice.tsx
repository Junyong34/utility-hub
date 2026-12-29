import type { CSSProperties } from 'react';

import { DOLLS, type DollId } from '../domain/dolls.ts';
import { MISS_MESSAGES, type MissReason } from '../domain/miss-reason.ts';
import type { AfterSweep } from '../domain/after-sweep.ts';
import { DollPicture } from './DollPicture.tsx';
import { SweepCard } from './Sweep.tsx';

export interface PlayResult {
  /** 뽑은 인형. 놓쳤으면 빈 배열 */
  dollIds: readonly DollId[];
  missReason: MissReason | null;
}

const CONFETTI_COLORS = ['#f04e23', '#ffe14d', '#2fa59a', '#9a7fd1', '#fff8e7'];
/** 카드 가운데에서 사방으로 퍼지는 종이 조각 */
const CONFETTI = Array.from({ length: 20 }, (_, index) => {
  const angle = (index / 20) * Math.PI * 2;
  const distance = index % 2 === 0 ? 190 : 145;
  return {
    color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
    to: `translate(${Math.round(Math.cos(angle) * distance)}px, ${Math.round(Math.sin(angle) * distance)}px) rotate(${index * 47}deg)`,
  };
});

function Confetti() {
  return (
    <div aria-hidden className="col-start-1 row-start-1 motion-reduce:hidden">
      {CONFETTI.map(({ color, to }) => (
        <span
          key={to}
          style={{ backgroundColor: color, '--to': to } as CSSProperties}
          className="absolute h-5 w-2.5 rounded-sm transition duration-700 ease-out [transform:var(--to)] starting:[transform:none]"
        />
      ))}
    </div>
  );
}

function SuccessCard({ dollIds }: { dollIds: readonly DollId[] }) {
  return (
    <div className="col-start-1 row-start-1 flex w-full max-w-72 flex-col items-center rounded-[2rem] bg-[#ffe14d] px-5 pb-6 pt-4 text-center text-[#211712] ring-8 ring-[#fff8e7] motion-safe:transition motion-safe:duration-300 motion-safe:starting:scale-50 motion-safe:starting:opacity-0">
      <div className="flex justify-center">
        {dollIds.map((id, index) => (
          <DollPicture
            key={`${id}-${index}`}
            id={id}
            className="size-36 min-w-0 shrink object-contain"
          />
        ))}
      </div>
      <strong className="text-5xl font-extrabold">성공!</strong>
      <span className="mt-2 text-lg font-bold">
        {dollIds.map(id => DOLLS[id].name).join(', ')}, 아래 문으로 나왔어요
      </span>
    </div>
  );
}

function MissCard({ reason }: { reason: MissReason }) {
  const { title, tip } = MISS_MESSAGES[reason];
  return (
    <div className="flex w-full max-w-72 flex-col items-center rounded-[2rem] bg-[#b3261e] px-5 py-6 text-center text-white ring-8 ring-[#fff8e7] motion-safe:transition motion-safe:duration-300 motion-safe:starting:-translate-y-10 motion-safe:starting:opacity-0">
      <strong className="text-5xl font-extrabold">실패!</strong>
      <span className="mt-3 text-xl font-bold">{title}</span>
      <span className="mt-1">{tip}</span>
    </div>
  );
}

/** 기계 위에 크게 떴다가 저절로 사라진다. 화면 낭독기에도 읽힌다. */
export function ResultNotice({
  result,
  sweep,
}: {
  result: PlayResult | null;
  /** 인형을 다 꺼낸 뒤에 넘긴다. 판 결과 대신 보여 준다. */
  sweep: AfterSweep | null;
}) {
  return (
    <div
      role="status"
      className="pointer-events-none absolute inset-0 z-20 grid place-items-center overflow-hidden break-keep px-6"
    >
      {sweep ? (
        <SweepCard sweep={sweep} />
      ) : result && result.dollIds.length > 0 ? (
        <>
          <Confetti />
          <SuccessCard dollIds={result.dollIds} />
        </>
      ) : result ? (
        <MissCard reason={result.missReason ?? 'missed'} />
      ) : null}
    </div>
  );
}
