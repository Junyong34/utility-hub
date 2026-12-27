'use client';

import {
  Area,
  ComposedChart,
  Line,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts';
import type { CostMonth } from '../public.ts';
import { formatDuration, formatSavingWon } from '../ui.ts';

/** 기간 막대의 손잡이 반지름. 그래프의 x축을 막대가 움직이는 길이와 맞춘다. */
const EDGE = 14;
const PLOT_MARGIN = { top: 24, right: EDGE, bottom: 26, left: EDGE };

function formatAxisWon(value: number): string {
  const size = Math.abs(value) / 10_000;
  const text =
    size >= 10_000
      ? `${Number((size / 10_000).toFixed(2)).toLocaleString('ko-KR')}억`
      : `${Number(size.toFixed(1)).toLocaleString('ko-KR')}만`;
  return `${value < 0 ? '−' : '+'}${text}`;
}

/** 가로선 몇 개만 긋는다. 유지를 뜻하는 0은 따로 굵게 그린다. */
function gridValues(low: number, high: number): number[] {
  const rough = Math.max(1, (high - low) / 3);
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step =
    magnitude *
    ([1, 2, 2.5, 5].find(factor => factor * magnitude >= rough) ?? 10);
  const values: number[] = [];
  for (let index = Math.ceil(low / step); index * step <= high; index += 1)
    if (index !== 0) values.push(index * step);
  return values;
}

interface PlotTextProps {
  /** recharts가 넘겨주는 기준점 */
  viewBox?: { x?: number; y?: number; width?: number };
  text: string;
  dx?: number;
  dy: number;
  anchor?: 'start' | 'end';
  at?: 'start' | 'end';
  className: string;
}

/** 선과 겹쳐도 읽히도록 글자 둘레를 배경색으로 두른다. */
function PlotText({
  viewBox,
  text,
  dx = 0,
  dy,
  anchor = 'start',
  at = 'start',
  className,
}: PlotTextProps) {
  const { x = 0, y = 0, width = 0 } = viewBox ?? {};
  return (
    <text
      x={x + (at === 'end' ? width : 0) + dx}
      y={y + dy}
      textAnchor={anchor}
      strokeWidth={4}
      strokeLinejoin="round"
      paintOrder="stroke"
      className={`stroke-canvas ${className}`}
    >
      {text}
    </text>
  );
}

interface SavingTrendChartProps {
  months: readonly CostMonth[];
  selectedMonth: number;
  recoveryMonth: number | null;
}

/**
 * 유지할 때보다 얼마나 적게 드는지. 누적 비용을 그대로 그리면 선이 겹쳐 차이가 보이지 않는다.
 * 같은 숫자를 글과 막대로 제공하므로 보조 기술과 키보드 순서에서 뺀다.
 */
export function SavingTrendChart({
  months,
  selectedMonth,
  recoveryMonth,
}: SavingTrendChartProps) {
  const points = months.map(({ month, keepWon, nowWon, waitWon }) => {
    const now = keepWon - nowWon;
    return {
      month,
      now,
      less: Math.max(0, now),
      more: Math.min(0, now),
      wait: waitWon === null ? null : keepWon - waitWon,
    };
  });
  const values = points.flatMap(({ now, wait }) =>
    wait === null ? [0, now] : [0, now, wait]
  );
  const low = Math.min(...values);
  const high = Math.max(...values);
  const room = Math.max(1, high - low) * 0.08;
  const lastMonth = points.length - 1;

  const selected = points[selectedMonth];
  const isLess = selected.now >= 0;
  const isEarly = selectedMonth / lastMonth < 0.45;
  const isRising = points[lastMonth].now >= points[0].now;
  // 0보다 아래에서는 선과 가로선 사이에 자리가 있을 때만 그 안에 적는다.
  const hasRoomAbove = isRising && selected.now < -(high - low) * 0.22;
  const recovery = recoveryMonth === null ? null : points[recoveryMonth];
  const isRecoveryHidden =
    recovery !== null &&
    !isLess &&
    Math.abs(recovery.month - selectedMonth) < lastMonth * 0.35;
  const isRecoveryNearStart =
    recovery !== null && recovery.month / lastMonth < 0.25;

  return (
    <div className="h-60 w-full sm:h-72" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <ComposedChart
          data={points}
          margin={PLOT_MARGIN}
          accessibilityLayer={false}
        >
          <XAxis dataKey="month" type="number" domain={[0, lastMonth]} hide />
          <YAxis domain={[low - room, high + room]} hide />
          <Area
            dataKey="less"
            stroke="none"
            fill="var(--primary)"
            fillOpacity={0.16}
            isAnimationActive={false}
            activeDot={false}
          />
          <Area
            dataKey="more"
            stroke="none"
            fill="var(--hairline-strong)"
            fillOpacity={0.35}
            isAnimationActive={false}
            activeDot={false}
          />
          {gridValues(low, high).map(value => (
            <ReferenceLine
              key={value}
              y={value}
              stroke="var(--hairline)"
              label={
                <PlotText
                  text={formatAxisWon(value)}
                  dx={value < 0 ? EDGE : -EDGE}
                  dy={-6}
                  at={value < 0 ? 'end' : 'start'}
                  anchor={value < 0 ? 'end' : 'start'}
                  className="fill-muted-foreground text-xs"
                />
              }
            />
          ))}
          <ReferenceLine
            y={0}
            stroke="var(--slate)"
            strokeWidth={1.5}
            label={
              <PlotText
                text="그대로 유지"
                dx={EDGE}
                dy={-7}
                at="end"
                anchor="end"
                className="fill-muted-foreground text-xs font-semibold"
              />
            }
          />
          <Line
            dataKey="wait"
            stroke="var(--slate)"
            strokeWidth={2}
            strokeDasharray="2 5"
            strokeLinecap="round"
            dot={false}
            activeDot={false}
            isAnimationActive={false}
          />
          <Line
            dataKey="now"
            stroke="var(--primary)"
            strokeWidth={3.5}
            strokeLinecap="round"
            dot={false}
            activeDot={false}
            isAnimationActive={false}
          />
          <ReferenceLine
            segment={[
              { x: selectedMonth, y: selected.now },
              { x: selectedMonth, y: low - room },
            ]}
            stroke="var(--ink)"
            strokeWidth={1.5}
          />
          {recovery ? (
            <ReferenceDot
              x={recovery.month}
              y={recovery.now}
              r={5.5}
              fill="var(--canvas)"
              stroke="var(--ink)"
              strokeWidth={3}
              label={
                isRecoveryHidden ? undefined : (
                  <PlotText
                    text={formatDuration(recovery.month)}
                    dx={isRecoveryNearStart ? 9 : 0}
                    dy={isRecoveryNearStart ? 28 : -8}
                    anchor={isRecoveryNearStart ? 'start' : 'end'}
                    className="fill-foreground text-[13px] font-bold"
                  />
                )
              }
            />
          ) : null}
          <ReferenceDot
            x={selectedMonth}
            y={selected.now}
            r={6}
            fill="var(--primary)"
            stroke="var(--canvas)"
            strokeWidth={3}
            label={
              <PlotText
                text={`${selectedMonth / 12}년 ${formatSavingWon(selected.now)}`}
                dx={!isLess && isEarly ? 18 : -6}
                dy={isLess || hasRoomAbove ? -8 : 28}
                anchor={!isLess && isEarly ? 'start' : 'end'}
                className="fill-primary-deep text-[13px] font-bold"
              />
            }
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
