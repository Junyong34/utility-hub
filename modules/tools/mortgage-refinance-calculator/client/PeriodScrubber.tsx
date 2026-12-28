'use client';

import { cn } from '@/shared/ui/class-names';

const THUMB = cn(
  '[&::-webkit-slider-thumb]:-mt-3 [&::-webkit-slider-thumb]:size-7 [&::-webkit-slider-thumb]:appearance-none',
  '[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-4 [&::-webkit-slider-thumb]:border-canvas',
  '[&::-webkit-slider-thumb]:bg-ink [&::-webkit-slider-thumb]:ring-1 [&::-webkit-slider-thumb]:ring-ink',
  '[&::-moz-range-thumb]:box-border [&::-moz-range-thumb]:size-7 [&::-moz-range-thumb]:rounded-full',
  '[&::-moz-range-thumb]:border-4 [&::-moz-range-thumb]:border-canvas [&::-moz-range-thumb]:bg-ink'
);
const TRACK = cn(
  '[&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:rounded-full',
  '[&::-webkit-slider-runnable-track]:bg-hairline-strong',
  '[&::-moz-range-track]:h-1 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-hairline-strong'
);

/** 그래프의 가로축을 겸하는 기간 막대. 0년 자리는 축을 맞추려고 두고 고르지는 못한다. */
export function PeriodScrubber({
  years,
  maxYears,
  onChange,
}: {
  years: number;
  maxYears: number;
  onChange: (years: number) => void;
}) {
  const middle = Math.round(maxYears / 2);
  return (
    <div className="-mt-6">
      <input
        type="range"
        aria-label="비교할 기간"
        aria-valuetext={`${years}년`}
        min={0}
        max={maxYears}
        step={1}
        value={years}
        onChange={event => onChange(Math.max(1, event.target.valueAsNumber))}
        className={cn(
          'relative block h-11 w-full cursor-pointer touch-pan-y appearance-none rounded-md bg-transparent',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
          TRACK,
          THUMB
        )}
      />
      <div
        aria-hidden="true"
        className="relative mx-3.5 h-4 text-xs text-muted-foreground"
      >
        {[0, middle, maxYears].map(year => (
          <span
            key={year}
            className="absolute -translate-x-1/2 whitespace-nowrap"
            style={{ left: `${(year / maxYears) * 100}%` }}
          >
            {year === 0 ? '지금' : `${year}년`}
          </span>
        ))}
      </div>
    </div>
  );
}
