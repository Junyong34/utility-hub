import type { CSSProperties } from 'react';

import { cn } from '@/shared/ui/class-names';

import {
  toAxisPercent,
  type RateAxis,
  type RateRange,
} from '../domain/comparison.ts';

export interface RateRangeBarProps {
  range: RateRange;
  axis: RateAxis;
  /** 움직이기 시작하는 시점(초). 여러 막대를 차례로 그릴 때 쓴다. */
  delay?: number;
}

/**
 * 공통 축 위의 최저~최고 막대. 처음에는 최저에서 자라나고, 값이 바뀌면 이어서 움직인다.
 * 값 문장은 부모가 스크린리더용으로 따로 둔다.
 */
export function RateRangeBar({ range, axis, delay = 0 }: RateRangeBarProps) {
  const { minRate, maxRate } = range;
  const left = toAxisPercent(minRate, axis);
  const isSingleRate = minRate === maxRate;

  return (
    // 좌우 여백은 축 끝에 닿은 막대의 값 글자가 들어갈 자리다.
    <div aria-hidden="true" className="relative mx-12 h-5">
      <div
        className="absolute inset-y-0 left-(--bar-left) flex w-(--bar-width) items-center transition-[left,width] duration-600 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none starting:w-0"
        style={
          {
            '--bar-left': `${left}%`,
            '--bar-width': `${toAxisPercent(maxRate, axis) - left}%`,
            transitionDelay: `${delay}s`,
          } as CSSProperties
        }
      >
        <span
          className={cn(
            'absolute right-full text-xs font-semibold whitespace-nowrap text-foreground tabular-nums',
            isSingleRate ? 'mr-3' : 'mr-1.5'
          )}
        >
          {minRate.toFixed(2)}%
        </span>
        <span
          className={cn(
            'absolute h-3 rounded-full bg-linear-to-r from-sunshine-500 to-primary transition-[height] duration-200 group-hover:h-4 group-focus-visible:h-4 group-aria-expanded:h-4 motion-reduce:transition-none',
            // 최저와 최고가 같으면 값 위치에 점을 찍는다.
            isSingleRate ? 'left-0 w-3 -translate-x-1/2' : 'inset-x-0'
          )}
        />
        {isSingleRate ? null : (
          <span className="absolute left-full ml-1.5 text-xs font-semibold whitespace-nowrap text-foreground tabular-nums">
            {maxRate.toFixed(2)}%
          </span>
        )}
      </div>
    </div>
  );
}
