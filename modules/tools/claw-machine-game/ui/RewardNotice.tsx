import type { CSSProperties } from 'react';
import Image from 'next/image';

import type { Reward } from '../domain/progress.ts';

/** 진열장 완성은 ResultNotice가 큰 카드로 보여 준다. */
type SmallReward = Exclude<Reward, { kind: 'shelf' }>;

const ORDINALS = ['첫째', '둘째', '셋째'];

function describe(reward: SmallReward): string {
  if (reward.kind === 'collection') return `${reward.name} 모두 모음!`;
  return reward.isBoardDone
    ? '빙고판 완성! 새 퀘스트가 왔어요'
    : `퀘스트 ${ORDINALS[reward.row]} 줄 완성!`;
}

/** 알림에서 위쪽 동전 개수로 날아가는 동전 */
const FLYING_COINS = Array.from({ length: 5 }, (_, index) => ({
  '--from': `translate(${40 + index * 7}cqw, ${30 + (index % 2) * 10}cqh) scale(1.6)`,
  transitionDelay: `${index * 110}ms`,
})) as readonly CSSProperties[];

/** 퀘스트와 묶음 보상을 기계 위쪽에 잠깐 보여 준다. */
export function RewardNotice({ rewards }: { rewards: readonly Reward[] }) {
  const small = rewards.filter(reward => reward.kind !== 'shelf');
  return (
    <div
      role="status"
      aria-label="보상"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden break-keep [container-type:size]"
    >
      <div className="mx-auto flex w-full flex-col items-start gap-2 pl-3 pr-24 pt-3 sm:items-center sm:px-32">
        {small.map(reward => (
          <p
            key={describe(reward)}
            className="flex items-center gap-2 rounded-2xl bg-[#211712] py-2 pl-2.5 pr-4 font-bold text-[#fffaf0] ring-3 ring-[#ffe14d] motion-safe:transition motion-safe:duration-300 motion-safe:starting:-translate-y-6 motion-safe:starting:opacity-0"
          >
            <Image
              src="/images/claw-machine-game/coin.webp"
              alt=""
              width={320}
              height={320}
              unoptimized
              className="size-8 shrink-0"
            />
            <span>
              {describe(reward)}{' '}
              <span className="whitespace-nowrap text-[#ffe14d]">
                동전 +{reward.coins}
              </span>
            </span>
          </p>
        ))}
      </div>
      {rewards.length > 0 ? (
        <div aria-hidden className="motion-reduce:hidden">
          {FLYING_COINS.map((style, index) => (
            <Image
              key={index}
              src="/images/claw-machine-game/coin.webp"
              alt=""
              width={320}
              height={320}
              unoptimized
              style={style}
              className="absolute left-24 top-0 size-7 -translate-y-8 opacity-0 transition duration-700 ease-in starting:opacity-100 starting:[transform:var(--from)]"
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
