'use client';

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CostMonth } from '../public.ts';
import { formatDuration, formatSignedWon } from '../ui.ts';

const AXIS = {
  tick: { fontSize: 12, fill: 'var(--slate)' },
  axisLine: false,
  tickLine: false,
} as const;

function formatAxisWon(value: number): string {
  if (value === 0) return '0';
  const size = Math.abs(value) / 10_000;
  const text =
    size >= 10_000
      ? `${Number((size / 10_000).toFixed(2)).toLocaleString('ko-KR')}억`
      : `${Number(size.toFixed(1)).toLocaleString('ko-KR')}만`;
  return `${value < 0 ? '−' : '+'}${text}`;
}

/** 유지를 뜻하는 0을 항상 눈금에 넣는다. */
function savingTicks(values: readonly number[]): number[] {
  const low = Math.min(0, ...values);
  const high = Math.max(0, ...values);
  const rough = Math.max(1, (high - low) / 4);
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step =
    magnitude *
    ([1, 2, 2.5, 5].find(factor => factor * magnitude >= rough) ?? 10);
  const first = Math.floor(low / step);
  const last = Math.ceil(high / step);
  return Array.from(
    { length: last - first + 1 },
    (_, index) => (first + index) * step
  );
}

interface SavingTrendChartProps {
  months: readonly CostMonth[];
  selectedMonth: number;
  recoveryMonth: number | null;
  waitName: string;
}

/**
 * 유지할 때보다 얼마나 적게 드는지. 누적 비용을 그대로 그리면 선이 겹쳐 차이가 보이지 않는다.
 * 같은 숫자를 표로 제공하므로 보조 기술과 키보드 순서에서 뺀다.
 */
export function SavingTrendChart({
  months,
  selectedMonth,
  recoveryMonth,
  waitName,
}: SavingTrendChartProps) {
  const points = months.map(({ month, keepWon, nowWon, waitWon }) => ({
    month,
    now: keepWon - nowWon,
    wait: waitWon === null ? null : keepWon - waitWon,
  }));
  const ticks = savingTicks(
    points.flatMap(({ now, wait }) => (wait === null ? [now] : [now, wait]))
  );
  const lastMonth = points.length - 1;
  const yearStep = lastMonth > 48 ? 2 : 1;
  const yearTicks = points
    .map(({ month }) => month)
    .filter(month => month % (yearStep * 12) === 0);
  const recovery = recoveryMonth === null ? null : points[recoveryMonth];

  return (
    <div className="h-64 w-full" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <LineChart
          data={points}
          margin={{ top: 8, right: 16, bottom: 0, left: 0 }}
          accessibilityLayer={false}
        >
          <CartesianGrid stroke="var(--hairline-soft)" vertical={false} />
          <XAxis
            dataKey="month"
            type="number"
            domain={[0, lastMonth]}
            ticks={yearTicks}
            tickFormatter={month => (month === 0 ? '지금' : `${month / 12}년`)}
            {...AXIS}
          />
          <YAxis
            width={64}
            ticks={ticks}
            domain={[ticks[0], ticks[ticks.length - 1]]}
            tickFormatter={formatAxisWon}
            {...AXIS}
          />
          <ReferenceLine
            y={0}
            stroke="var(--hairline-strong)"
            strokeWidth={3}
          />
          <ReferenceLine
            x={selectedMonth}
            stroke="var(--slate)"
            strokeDasharray="2 3"
          />
          <Tooltip
            isAnimationActive={false}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as
                | (typeof points)[number]
                | undefined;
              if (!active || !point) return null;
              return (
                <div className="rounded-lg border border-hairline-strong bg-canvas px-3 py-2 text-xs text-foreground shadow-card">
                  <p className="font-semibold">
                    {point.month === 0
                      ? '지금'
                      : `${formatDuration(point.month)} 뒤`}
                    , 유지와 비교
                  </p>
                  <dl className="mt-1 grid grid-cols-[auto_auto] gap-x-3 gap-y-0.5">
                    <dt className="text-muted-foreground">지금 갈아타기</dt>
                    <dd className="text-end font-medium tabular-nums">
                      {formatSignedWon(point.now)}
                    </dd>
                    {point.wait === null ? null : (
                      <>
                        <dt className="text-muted-foreground">{waitName}</dt>
                        <dd className="text-end font-medium tabular-nums">
                          {formatSignedWon(point.wait)}
                        </dd>
                      </>
                    )}
                  </dl>
                </div>
              );
            }}
          />
          <Line
            dataKey="wait"
            stroke="var(--ink)"
            strokeWidth={2.5}
            strokeDasharray="6 5"
            dot={false}
            isAnimationActive={false}
          />
          <Line
            dataKey="now"
            stroke="var(--primary-deep)"
            strokeWidth={3}
            dot={false}
            isAnimationActive={false}
          />
          {recovery ? (
            <ReferenceDot
              x={recovery.month}
              y={recovery.now}
              r={5}
              fill="var(--canvas)"
              stroke="var(--primary-deep)"
              strokeWidth={3}
            />
          ) : null}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
