'use client';

import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import type { BalanceChartDatum } from '../../public';
import { formatWon, formatWonShort } from '../../ui/planner/format';

const SERIES_COLOR: Record<BalanceChartDatum['id'], string> = {
  paid: 'var(--chart-4)',
  loan: 'var(--chart-2)',
  cash: 'var(--chart-1)',
};

/** 납부 현황: 이미 낸 금액 · 대출 실행 · 내 현금을 한 줄 누적 막대로 보여준다 */
export function BalanceChart({ data }: { data: BalanceChartDatum[] }) {
  const total = data.reduce((sum, datum) => sum + datum.value, 0);
  const row = Object.fromEntries(data.map(datum => [datum.id, datum.value]));

  return (
    <div className="flex flex-col gap-3">
      {total > 0 ? (
        <div className="h-14 w-full" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={[row]}
              layout="vertical"
              margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
            >
              <XAxis type="number" hide domain={[0, total]} />
              <YAxis type="category" hide />
              <Tooltip
                cursor={false}
                formatter={(value, name) => [
                  formatWon(Number(value)),
                  data.find(datum => datum.id === name)?.label ?? String(name),
                ]}
              />
              {data.map((datum, index) => (
                <Bar
                  key={datum.id}
                  dataKey={datum.id}
                  stackId="balance"
                  fill={SERIES_COLOR[datum.id]}
                  radius={
                    index === 0
                      ? [6, 0, 0, 6]
                      : index === data.length - 1
                        ? [0, 6, 6, 0]
                        : 0
                  }
                  isAnimationActive={false}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          금액을 입력하면 납부 현황을 보여줘요.
        </p>
      )}
      <ul className="grid gap-1.5 text-sm sm:grid-cols-3">
        {data.map(datum => (
          <li
            key={datum.id}
            className="flex items-center justify-between gap-2 sm:flex-col sm:items-start"
          >
            <span className="inline-flex items-center gap-2 text-muted-foreground">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-sm"
                style={{ background: SERIES_COLOR[datum.id] }}
              />
              {datum.label}
            </span>
            <span className="font-medium tabular-nums">
              {formatWonShort(datum.value)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
