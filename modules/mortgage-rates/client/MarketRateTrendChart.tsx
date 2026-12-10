'use client';

import { format, parseISO } from 'date-fns';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import type { MissingRange } from '../domain/contract.ts';
import type { MarketChartRow } from '../domain/observations.ts';

export interface MarketRateTrendChartProps {
  rows: MarketChartRow[];
  /** 두 만기에 공통으로 값이 없는 구간. 차트에 "관측값 없음"으로 표시한다. */
  missingRanges: MissingRange[];
  shortLabel: string;
  longLabel: string;
  ariaLabel: string;
}

const SHORT_COLOR = 'var(--ink)';
const LONG_COLOR = 'var(--primary)';

function formatTick(date: string): string {
  return format(parseISO(date), 'M.d');
}

function formatTooltipLabel(label: unknown): string {
  return typeof label === 'string'
    ? `${format(parseISO(label), 'yyyy.MM.dd')} 기준`
    : '';
}

export function MarketRateTrendChart({
  rows,
  missingRanges,
  shortLabel,
  longLabel,
  ariaLabel,
}: MarketRateTrendChartProps) {
  return (
    <figure className="m-0">
      <div role="img" aria-label={ariaLabel} className="h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={rows}
            margin={{ top: 8, right: 8, bottom: 0, left: -12 }}
          >
            <CartesianGrid stroke="var(--hairline-soft)" vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={formatTick}
              tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
              tickLine={false}
              axisLine={{ stroke: 'var(--hairline)' }}
              minTickGap={24}
            />
            <YAxis
              domain={['dataMin - 0.1', 'dataMax + 0.1']}
              tickFormatter={value => Number(value).toFixed(2)}
              tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
              tickLine={false}
              axisLine={false}
              width={48}
            />
            {missingRanges.map(range => (
              <ReferenceArea
                key={`${range.start}-${range.end}`}
                x1={range.start}
                x2={range.end}
                fill="var(--muted)"
                fillOpacity={0.7}
                label={{
                  value: '관측값 없음',
                  position: 'insideBottom',
                  fontSize: 10,
                  fill: 'var(--muted-foreground)',
                }}
              />
            ))}
            <Tooltip
              labelFormatter={formatTooltipLabel}
              formatter={(value, name) => [
                value === null || value === undefined
                  ? '관측값 없음'
                  : `${Number(value).toFixed(3)}%`,
                name,
              ]}
            />
            <Line
              type="linear"
              dataKey="long"
              name={longLabel}
              stroke={LONG_COLOR}
              strokeWidth={2.5}
              dot={false}
              connectNulls={false}
              isAnimationActive={false}
            />
            <Line
              type="linear"
              dataKey="short"
              name={shortLabel}
              stroke={SHORT_COLOR}
              strokeWidth={2.5}
              dot={false}
              connectNulls={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="h-[3px] w-3.5 rounded-full"
            style={{ background: LONG_COLOR }}
          />
          {longLabel}
        </span>
        <span className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="h-[3px] w-3.5 rounded-full"
            style={{ background: SHORT_COLOR }}
          />
          {shortLabel}
        </span>
        <span>끊긴 구간 = 관측값 없음(잇지 않음)</span>
      </figcaption>
    </figure>
  );
}
