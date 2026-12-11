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
import { PAYMENT_SERIES_COLOR } from '../../ui/planner/series-colors';

function sharePercent(value: number, total: number): number {
  return total > 0 ? Math.round((value / total) * 100) : 0;
}

function BalanceChartTooltip({
  data,
  total,
}: {
  data: BalanceChartDatum[];
  total: number;
}) {
  return (
    <div className="min-w-60 rounded-lg border border-hairline-strong bg-canvas px-3.5 py-3 text-foreground shadow-card">
      <div className="flex items-baseline justify-between gap-4 border-b border-hairline-soft pb-2">
        <span className="text-xs leading-[1.4] font-semibold text-muted-foreground">
          납부 구성
        </span>
        <span className="text-[0.8125rem] leading-[1.4] font-semibold whitespace-nowrap tabular-nums">
          {formatWon(total)}
        </span>
      </div>
      <dl className="mt-2 flex flex-col gap-1.5">
        {data.map(datum => (
          <div
            key={datum.id}
            className="flex items-baseline justify-between gap-4"
          >
            <dt className="flex items-center gap-2 text-[0.8125rem] leading-[1.4] text-muted-foreground">
              <span
                aria-hidden="true"
                className="size-2 shrink-0 rounded-full"
                style={{ background: PAYMENT_SERIES_COLOR[datum.id] }}
              />
              <span>{datum.label}</span>
              <span className="text-xs tabular-nums">
                {sharePercent(datum.value, total)}%
              </span>
            </dt>
            <dd className="text-[0.8125rem] leading-[1.4] font-semibold whitespace-nowrap tabular-nums">
              {formatWon(datum.value)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** 납부 현황: 이미 낸 금액 · 대출 실행 · 내 현금을 한 줄 누적 막대로 보여준다 */
export function BalanceChart({ data }: { data: BalanceChartDatum[] }) {
  const total = data.reduce((sum, datum) => sum + datum.value, 0);
  const visibleIds = data
    .filter(datum => datum.value > 0)
    .map(datum => datum.id);
  const row = Object.fromEntries(data.map(datum => [datum.id, datum.value]));

  return (
    <div className="flex flex-col gap-4">
      {total > 0 ? (
        <div
          className="h-12 w-full [&_.recharts-wrapper]:overflow-visible"
          aria-hidden="true"
        >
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
                allowEscapeViewBox={{ x: false, y: true }}
                wrapperStyle={{ zIndex: 20, pointerEvents: 'none' }}
                content={({ active }) =>
                  active ? (
                    <BalanceChartTooltip data={data} total={total} />
                  ) : null
                }
              />
              {data.map(datum => {
                const isFirst = visibleIds[0] === datum.id;
                const isLast = visibleIds[visibleIds.length - 1] === datum.id;
                const radius: [number, number, number, number] = [
                  isFirst ? 6 : 0,
                  isLast ? 6 : 0,
                  isLast ? 6 : 0,
                  isFirst ? 6 : 0,
                ];

                return (
                  <Bar
                    key={datum.id}
                    dataKey={datum.id}
                    stackId="balance"
                    fill={PAYMENT_SERIES_COLOR[datum.id]}
                    radius={radius}
                    isAnimationActive={false}
                  />
                );
              })}
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="text-sm leading-[1.5] text-pretty text-muted-foreground">
          금액을 입력하면 납부 현황을 보여줘요.
        </p>
      )}
      <ul className="grid gap-2.5 sm:grid-cols-3 sm:gap-4">
        {data.map(datum => (
          <li
            key={datum.id}
            className="flex items-baseline justify-between gap-2 sm:flex-col sm:items-start sm:gap-1"
          >
            <span className="inline-flex items-center gap-2 text-[0.8125rem] leading-[1.4] text-muted-foreground">
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 rounded-full"
                style={{ background: PAYMENT_SERIES_COLOR[datum.id] }}
              />
              <span>{datum.label}</span>
              {total > 0 ? (
                <span className="text-xs tabular-nums">
                  {sharePercent(datum.value, total)}%
                </span>
              ) : null}
            </span>
            <span className="text-base leading-[1.35] font-semibold whitespace-nowrap text-foreground tabular-nums">
              {formatWonShort(datum.value)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
