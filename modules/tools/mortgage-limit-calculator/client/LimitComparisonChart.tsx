'use client';

import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge } from '@/shared/ui/badge';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import type { BlockingReason, MortgageLimitResult } from '../public.ts';

interface ChartRow {
  reason: BlockingReason;
  name: string;
  amount: number;
  isActive: boolean;
  isBinding: boolean;
  inactiveLabel?: string;
}

function buildChartRows(result: MortgageLimitResult): ChartRow[] {
  return [
    {
      reason: 'ltv',
      name: 'LTV 한도',
      amount: result.ltvLimit,
      isActive: true,
      isBinding: result.bindingReasons.includes('ltv'),
    },
    {
      reason: 'price-cap',
      name: '총액 상한',
      amount: result.priceCapLimit ?? 0,
      isActive: result.priceCapLimit !== null,
      isBinding: result.bindingReasons.includes('price-cap'),
      inactiveLabel: result.priceCapApplied
        ? '제한 없음 (비수도권 비규제)'
        : '미적용 (정책대출 기준)',
    },
    {
      reason: 'dsr',
      name: 'DSR 한도',
      amount: result.dsrLimit ?? 0,
      isActive: result.dsrLimit !== null,
      isBinding: result.bindingReasons.includes('dsr'),
      inactiveLabel: '미적용 (DTI 기준 계산)',
    },
    {
      reason: 'dti',
      name:
        result.dtiLimit !== null
          ? `DTI ${result.dtiLimitPercent}% 한도`
          : 'DTI 한도',
      amount: result.dtiLimit ?? 0,
      isActive: result.dtiLimit !== null,
      isBinding: result.bindingReasons.includes('dti'),
      inactiveLabel: '미적용 (고급 설정에서 켜기)',
    },
  ];
}

function formatAxisWon(value: number): string {
  if (value <= 0) return '0';
  if (value >= 100_000_000) {
    const eok = value / 100_000_000;
    return Number.isInteger(eok) ? `${eok}억` : `${eok.toFixed(1)}억`;
  }
  return `${Math.round(value / 10_000).toLocaleString('ko-KR')}만`;
}

function ChartTooltipContent({ row }: { row: ChartRow }) {
  return (
    <div className="rounded-lg border border-hairline-strong bg-canvas px-3 py-2 text-xs text-foreground shadow-card">
      <p className="font-semibold">{row.name}</p>
      <p className="mt-1 tabular-nums">
        {row.isActive
          ? `${formatCurrencyToKoreanUnits(row.amount)} (${row.amount.toLocaleString('ko-KR')}원)`
          : row.inactiveLabel}
      </p>
      {row.isBinding ? (
        <p className="mt-0.5 font-semibold text-primary-text">
          가장 낮은 한도(막는 기준)
        </p>
      ) : null}
    </div>
  );
}

interface LimitComparisonChartProps {
  result: MortgageLimitResult;
}

/** LTV / 총액 상한 / DSR / DTI 4가지 기준을 가로 막대 차트로 비교합니다. */
export function LimitComparisonChart({ result }: LimitComparisonChartProps) {
  const rows = buildChartRows(result);
  const maxActiveAmount = Math.max(
    100_000_000,
    ...rows.filter(row => row.isActive).map(row => row.amount)
  );

  return (
    <div className="space-y-4">
      <div className="h-56 w-full" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart
            data={rows}
            layout="vertical"
            margin={{ top: 4, right: 20, bottom: 4, left: 8 }}
          >
            <XAxis
              type="number"
              domain={[0, maxActiveAmount]}
              tickFormatter={formatAxisWon}
              tick={{ fontSize: 12, fill: '#695c4c' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={72}
              tick={{ fontSize: 12, fontWeight: 600, fill: '#211712' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: 'rgba(255, 106, 0, 0.06)' }}
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) {
                  return null;
                }
                const datum = payload[0]?.payload as ChartRow | undefined;
                return datum ? <ChartTooltipContent row={datum} /> : null;
              }}
            />
            <Bar
              dataKey="amount"
              radius={[0, 6, 6, 0]}
              barSize={24}
              isAnimationActive={false}
            >
              {rows.map(row => {
                let fill = '#d6c2a0';
                if (!row.isActive) {
                  fill = '#eee3cf';
                } else if (row.isBinding) {
                  fill = '#ff6a00';
                }
                return <Cell key={row.reason} fill={fill} />;
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <ul
        data-testid="limit-comparison-list"
        className="grid gap-2 calculator-fields"
      >
        {rows.map(row => (
          <li
            key={row.reason}
            className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border px-3.5 py-2.5 text-sm ${
              row.isBinding
                ? 'border-primary/40 bg-cream-soft/80'
                : 'border-hairline-soft bg-card'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 rounded-full"
                style={{
                  backgroundColor: !row.isActive
                    ? '#eee3cf'
                    : row.isBinding
                      ? '#ff6a00'
                      : '#d6c2a0',
                }}
              />
              <span className="font-semibold text-foreground">{row.name}</span>
              {row.isBinding ? (
                <Badge variant="default" className="px-2 py-0 text-[11px]">
                  막는 기준
                </Badge>
              ) : null}
            </div>
            <span className="min-w-0 font-semibold tabular-nums wrap-anywhere text-foreground">
              {row.isActive
                ? formatCurrencyToKoreanUnits(row.amount)
                : row.inactiveLabel}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
