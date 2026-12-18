'use client';

import * as React from 'react';
import { useReducedMotion } from 'framer-motion';
import {
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import type { ApartmentSaleRecord } from '../domain/contract.ts';
import { isDirectDeal } from '../domain/price-summary.ts';

export interface ApartmentPriceChartProps {
  records: readonly ApartmentSaleRecord[];
  selectedSaleId: string | null;
  onSelectSalePrice: (record: ApartmentSaleRecord) => void;
}

interface ScatterPoint {
  ts: number;
  priceEok: number;
  record: ApartmentSaleRecord;
}

function formatDateTick(ts: number): string {
  const d = new Date(ts);
  const yy = String(d.getUTCFullYear()).slice(-2);
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${yy}.${mm}`;
}

export default function ApartmentPriceChart({
  records,
  selectedSaleId,
  onSelectSalePrice,
}: ApartmentPriceChartProps) {
  const reduceMotion = useReducedMotion();
  const [focusedRecord, setFocusedRecord] =
    React.useState<ApartmentSaleRecord | null>(null);

  const points: ScatterPoint[] = React.useMemo(
    () =>
      records.map(record => ({
        ts: Date.parse(`${record.contractDate}T00:00:00Z`),
        priceEok: Math.round((record.priceWon / 100_000_000) * 100) / 100,
        record,
      })),
    [records]
  );

  const activePointRecord =
    focusedRecord && records.some(r => r.id === focusedRecord.id)
      ? focusedRecord
      : (records.find(r => r.id === selectedSaleId) ?? records[0] ?? null);

  const hasDirectDeal = records.some(record =>
    isDirectDeal(record.dealingType)
  );

  return (
    <div
      data-testid="apartment-price-scatter-chart"
      className="space-y-2 rounded-lg border border-hairline-soft bg-surface p-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-medium text-foreground">
          거래 분포 ({records.length}건 · 점을 누르면 거래 정보를 확인합니다)
        </span>
        {activePointRecord ? (
          <span className="text-muted-foreground tabular-nums">
            {activePointRecord.contractDate} · {activePointRecord.floor}층 ·{' '}
            {formatCurrencyToKoreanUnits(activePointRecord.priceWon)}
          </span>
        ) : null}
      </div>

      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
            <CartesianGrid
              stroke="var(--hairline-soft)"
              strokeDasharray="3 3"
            />
            <XAxis
              type="number"
              dataKey="ts"
              domain={['auto', 'auto']}
              tickFormatter={formatDateTick}
              tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
              stroke="var(--hairline)"
            />
            <YAxis
              type="number"
              dataKey="priceEok"
              domain={['auto', 'auto']}
              tickFormatter={val => `${val}억`}
              width={48}
              tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
              stroke="var(--hairline)"
            />
            <Tooltip
              isAnimationActive={false}
              cursor={{ strokeDasharray: '3 3', stroke: 'var(--primary)' }}
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const point = payload[0]?.payload as ScatterPoint | undefined;
                if (!point) return null;
                const { record } = point;
                const directDeal = isDirectDeal(record.dealingType);
                const extraParts = [
                  directDeal ? '직거래' : null,
                  record.aptDong ?? null,
                  record.registrationDate ? '등기완료' : null,
                ].filter((part): part is string => part !== null);
                return (
                  <div className="rounded-md border border-hairline-strong bg-canvas px-2.5 py-1.5 text-xs shadow-subtle">
                    <p className="font-semibold text-foreground tabular-nums">
                      {formatCurrencyToKoreanUnits(record.priceWon)}
                    </p>
                    <p className="text-muted-foreground tabular-nums">
                      {record.contractDate} · {record.floor}층 ·{' '}
                      {record.exclusiveAreaM2}㎡
                    </p>
                    {extraParts.length > 0 ? (
                      <p className="mt-0.5 text-[11px] font-medium text-primary-deep">
                        {extraParts.join(' · ')}
                      </p>
                    ) : null}
                  </div>
                );
              }}
            />
            <Scatter
              data={points}
              isAnimationActive={!reduceMotion}
              onClick={data => {
                const payload = (data as { payload?: ScatterPoint })?.payload;
                if (payload?.record) {
                  setFocusedRecord(payload.record);
                  onSelectSalePrice(payload.record);
                }
              }}
            >
              {points.map(point => {
                const isSelected = point.record.id === selectedSaleId;
                const directDeal = isDirectDeal(point.record.dealingType);
                return (
                  <Cell
                    key={point.record.id}
                    fill={
                      isSelected
                        ? 'var(--primary)'
                        : directDeal
                          ? 'var(--canvas)'
                          : 'var(--ink)'
                    }
                    stroke={
                      directDeal
                        ? 'var(--primary-deep)'
                        : isSelected
                          ? 'var(--primary)'
                          : 'none'
                    }
                    strokeWidth={directDeal ? 1.75 : 0}
                    fillOpacity={isSelected || directDeal ? 1 : 0.65}
                    r={isSelected ? 6 : 4}
                  />
                );
              })}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      <ul
        aria-label="차트 점 설명"
        className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground"
      >
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2 rounded-full bg-ink opacity-65"
          />
          중개거래
        </li>
        {hasDirectDeal ? (
          <li className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2 rounded-full border-[1.75px] border-primary-deep bg-canvas"
            />
            직거래
          </li>
        ) : null}
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-3 rounded-full bg-primary" />
          선택한 거래
        </li>
      </ul>
    </div>
  );
}
