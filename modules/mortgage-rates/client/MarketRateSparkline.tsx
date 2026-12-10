'use client';

import { format, parseISO } from 'date-fns';
import {
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import type { MarketObservation, MissingRange } from '../domain/contract.ts';

export interface MarketRateSparklineProps {
  observations: MarketObservation[];
  /** 값이 없는 구간. 선을 잇지 않고 회색으로 표시한다. */
  missingRanges: MissingRange[];
  ariaLabel: string;
}

function formatTooltipLabel(label: unknown): string {
  return typeof label === 'string' ? format(parseISO(label), 'yyyy.MM.dd') : '';
}

/** 지표 하나의 최근 추이를 보여주는 작은 선 그래프 */
export function MarketRateSparkline({
  observations,
  missingRanges,
  ariaLabel,
}: MarketRateSparklineProps) {
  return (
    <div role="img" aria-label={ariaLabel} className="h-14 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={observations}
          margin={{ top: 4, right: 2, bottom: 4, left: 2 }}
        >
          <XAxis dataKey="date" hide />
          <YAxis domain={['dataMin - 0.02', 'dataMax + 0.02']} hide />
          {missingRanges.map(range => (
            <ReferenceArea
              key={range.start}
              x1={range.start}
              x2={range.end}
              fill="var(--muted-foreground)"
              fillOpacity={0.18}
            />
          ))}
          <Tooltip
            labelFormatter={formatTooltipLabel}
            formatter={value => [`${Number(value).toFixed(3)}%`]}
            separator=""
            contentStyle={{
              padding: '4px 8px',
              fontSize: 12,
              borderRadius: 8,
              background: 'var(--card)',
              borderColor: 'var(--hairline)',
            }}
          />
          <Line
            type="linear"
            dataKey="value"
            name=""
            stroke="var(--primary)"
            strokeWidth={2}
            dot={false}
            connectNulls={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
