'use client';

import type { ReactElement } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { RepaymentSeries } from '../public.ts';
import { formatRoundedWon } from '../ui/display-formatting.ts';

export type RepaymentTrendView = 'interest' | 'balance';

const COLORS = {
  interest: 'var(--primary-deep)',
  principal: 'var(--ink)',
  base: 'var(--slate)',
} as const;

const AXIS = {
  tick: { fontSize: 12, fill: 'var(--slate)' },
  axisLine: false,
  tickLine: false,
} as const;

const MARGIN = { top: 8, right: 8, bottom: 0, left: 0 };

function formatAxisWon(value: number): string {
  if (value >= 100_000_000)
    return `${Number((value / 100_000_000).toFixed(1)).toLocaleString('ko-KR')}억`;
  if (value >= 10_000)
    return `${Math.round(value / 10_000).toLocaleString('ko-KR')}만`;
  return value.toLocaleString('ko-KR');
}

/** 눈금을 1·2·2.5·5 단위로 맞춰 9,500만처럼 읽기 어려운 값을 피한다. */
function wonAxis(max: number) {
  if (max <= 0) return AXIS;
  const rough = max / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step =
    magnitude *
    ([1, 2, 2.5, 5].find(factor => factor * magnitude >= rough) ?? 10);
  const ticks = Array.from(
    { length: Math.ceil(max / step) + 1 },
    (_, index) => index * step
  );
  return { ...AXIS, ticks, domain: [0, ticks[ticks.length - 1]] };
}

interface TooltipRow {
  label: string;
  value: number;
}

function ChartTooltip({ title, rows }: { title: string; rows: TooltipRow[] }) {
  return (
    <div className="rounded-lg border border-hairline-strong bg-canvas px-3 py-2 text-xs text-foreground shadow-card">
      <p className="font-semibold">{title}</p>
      <dl className="mt-1 grid grid-cols-[auto_auto] gap-x-3 gap-y-0.5">
        {rows.map(({ label, value }) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-end font-medium tabular-nums">
              {formatRoundedWon(value)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** 같은 숫자를 표와 요약 문장으로 제공하므로 그래프는 보조 기술과 키보드 순서에서 뺀다. */
function ChartFrame({ children }: { children: ReactElement }) {
  return (
    <div className="h-56 w-full" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        {children}
      </ResponsiveContainer>
    </div>
  );
}

function trendPoints(
  series: RepaymentSeries,
  base: RepaymentSeries | null,
  view: RepaymentTrendView,
  principal: number
) {
  const valueAt = (target: RepaymentSeries, index: number) => {
    if (index === 0) return view === 'interest' ? 0 : principal;
    const period = target.periods[index - 1];
    if (!period) return undefined;
    return view === 'interest'
      ? period.cumulativeInterest
      : period.remainingBalance;
  };
  const length = Math.max(series.periods.length, base?.periods.length ?? 0);
  return Array.from({ length: length + 1 }, (_, index) => ({
    index,
    now: valueAt(series, index),
    base: base ? valueAt(base, index) : undefined,
  }));
}

/** 낸 이자 합계 또는 남은 대출금. 조건을 바꾸면 처음 조건을 점선으로 겹친다. */
export function RepaymentTrendChart({
  series,
  base,
  view,
  principal,
}: {
  series: RepaymentSeries;
  base: RepaymentSeries | null;
  view: RepaymentTrendView;
  principal: number;
}) {
  const unit = series.unit === 'year' ? '년' : '개월';
  const points = trendPoints(series, base, view, principal);
  const max = Math.max(
    ...points.flatMap(point => [point.now ?? 0, point.base ?? 0])
  );
  return (
    <ChartFrame>
      <LineChart data={points} margin={MARGIN} accessibilityLayer={false}>
        <CartesianGrid stroke="var(--hairline-soft)" vertical={false} />
        <XAxis
          dataKey="index"
          type="number"
          domain={[0, points.length - 1]}
          tickCount={6}
          allowDecimals={false}
          tickFormatter={value => `${value}${unit}`}
          {...AXIS}
        />
        <YAxis width={52} tickFormatter={formatAxisWon} {...wonAxis(max)} />
        <Tooltip
          isAnimationActive={false}
          content={({ active, payload }) => {
            const point = payload?.[0]?.payload as
              | (typeof points)[number]
              | undefined;
            if (!active || !point) return null;
            const rows = [
              { label: base ? '바꾼 조건' : '금액', value: point.now },
              { label: '처음 조건', value: point.base },
            ].filter((row): row is TooltipRow => row.value !== undefined);
            return (
              <ChartTooltip title={`${point.index}${unit} 뒤`} rows={rows} />
            );
          }}
        />
        {base ? (
          <Line
            dataKey="base"
            stroke={COLORS.base}
            strokeWidth={2}
            strokeDasharray="6 5"
            dot={false}
            activeDot={false}
            isAnimationActive={false}
          />
        ) : null}
        <Line
          dataKey="now"
          stroke={COLORS.interest}
          strokeWidth={3}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ChartFrame>
  );
}

/** 기간마다 내는 원금과 이자. 만기일시는 이자만 그린다. */
export function RepaymentCompositionChart({
  series,
  showPrincipal,
}: {
  series: RepaymentSeries;
  showPrincipal: boolean;
}) {
  const unit = series.unit === 'year' ? '년' : '개월';
  const max = Math.max(
    ...series.periods.map(period =>
      showPrincipal ? period.principal + period.interest : period.interest
    )
  );
  return (
    <ChartFrame>
      <BarChart
        data={series.periods}
        margin={MARGIN}
        barCategoryGap="20%"
        accessibilityLayer={false}
      >
        <CartesianGrid stroke="var(--hairline-soft)" vertical={false} />
        <XAxis
          dataKey="index"
          minTickGap={16}
          tickFormatter={value => `${value}${unit}`}
          {...AXIS}
        />
        <YAxis width={52} tickFormatter={formatAxisWon} {...wonAxis(max)} />
        <Tooltip
          isAnimationActive={false}
          cursor={{ fill: 'var(--hairline-soft)', opacity: 0.5 }}
          content={({ active, payload }) => {
            const period = payload?.[0]?.payload as
              | RepaymentSeries['periods'][number]
              | undefined;
            if (!active || !period) return null;
            return (
              <ChartTooltip
                title={`${period.index}${unit} 차`}
                rows={[
                  { label: '원금', value: period.principal },
                  { label: '이자', value: period.interest },
                ]}
              />
            );
          }}
        />
        {showPrincipal ? (
          <Bar
            dataKey="principal"
            stackId="payment"
            fill={COLORS.principal}
            isAnimationActive={false}
          />
        ) : null}
        <Bar
          dataKey="interest"
          stackId="payment"
          fill={COLORS.interest}
          isAnimationActive={false}
        />
      </BarChart>
    </ChartFrame>
  );
}
