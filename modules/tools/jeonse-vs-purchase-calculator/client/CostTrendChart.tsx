'use client';

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CostRow } from '../public.ts';
import { formatCost } from '../ui.ts';

export const COST_COLORS = {
  purchase: 'var(--primary-deep)',
  jeonse: 'var(--ink)',
} as const;

const AXIS = {
  tick: { fontSize: 12, fill: 'var(--slate)' },
  axisLine: false,
  tickLine: false,
} as const;

function formatAxisWon(value: number): string {
  const size = Math.abs(value);
  const text =
    size >= 100_000_000
      ? `${Number((size / 100_000_000).toFixed(2)).toLocaleString('ko-KR')}억`
      : size >= 10_000
        ? `${Math.round(size / 10_000).toLocaleString('ko-KR')}만`
        : '0';
  return value < 0 ? `−${text}` : text;
}

/** 집값이 오르면 비용이 음수가 될 수 있어 0을 포함한 위아래 눈금을 만든다. */
function costTicks(values: readonly number[]): number[] {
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

/** 해마다 쌓이는 비용. 같은 숫자를 표로 제공하므로 보조 기술과 키보드 순서에서 뺀다. */
export function CostTrendChart({ rows }: { rows: readonly CostRow[] }) {
  const points = rows.map(({ year, purchase, jeonse }) => ({
    year,
    purchase: purchase.costWon,
    jeonse: jeonse.costWon,
  }));
  const ticks = costTicks(
    points.flatMap(({ purchase, jeonse }) => [purchase, jeonse])
  );

  const yearStep = points.length > 10 ? 5 : points.length > 4 ? 2 : 1;
  const yearTicks = points
    .map(({ year }) => year)
    .filter(year => year % yearStep === 0);

  return (
    <div className="h-64 w-full" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <LineChart
          data={points}
          margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
          accessibilityLayer={false}
        >
          <CartesianGrid stroke="var(--hairline-soft)" vertical={false} />
          <XAxis
            dataKey="year"
            type="number"
            domain={[1, points.length]}
            ticks={yearTicks}
            tickFormatter={year => `${year}년`}
            {...AXIS}
          />
          <YAxis
            width={60}
            ticks={ticks}
            domain={[ticks[0], ticks[ticks.length - 1]]}
            tickFormatter={formatAxisWon}
            {...AXIS}
          />
          <ReferenceLine y={0} stroke="var(--hairline-strong)" />
          <Tooltip
            isAnimationActive={false}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as
                | (typeof points)[number]
                | undefined;
              if (!active || !point) return null;
              return (
                <div className="rounded-lg border border-hairline-strong bg-canvas px-3 py-2 text-xs text-foreground shadow-card">
                  <p className="font-semibold">{point.year}년 뒤 나온다면</p>
                  <dl className="mt-1 grid grid-cols-[auto_auto] gap-x-3 gap-y-0.5">
                    <dt className="text-muted-foreground">매매 비용</dt>
                    <dd className="text-end font-medium tabular-nums">
                      {formatCost(point.purchase)}
                    </dd>
                    <dt className="text-muted-foreground">전세 비용</dt>
                    <dd className="text-end font-medium tabular-nums">
                      {formatCost(point.jeonse)}
                    </dd>
                  </dl>
                </div>
              );
            }}
          />
          <Line
            dataKey="jeonse"
            stroke={COST_COLORS.jeonse}
            strokeWidth={2.5}
            strokeDasharray="6 5"
            dot={false}
            isAnimationActive={false}
          />
          <Line
            dataKey="purchase"
            stroke={COST_COLORS.purchase}
            strokeWidth={3}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
