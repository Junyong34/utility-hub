'use client';

import dynamic from 'next/dynamic';

import type { MarketRateSparklineChartProps } from './MarketRateSparklineChart.tsx';

// 메뉴가 이 페이지를 미리 받을 때 recharts까지 받지 않도록 나눈다.
const MarketRateSparklineChart = dynamic(
  () =>
    import('./MarketRateSparklineChart.tsx').then(
      module => module.MarketRateSparklineChart
    ),
  { ssr: false }
);

export interface MarketRateSparklineProps extends MarketRateSparklineChartProps {
  ariaLabel: string;
}

/** 지표 하나의 최근 추이를 보여주는 작은 선 그래프 */
export function MarketRateSparkline({
  ariaLabel,
  ...chartProps
}: MarketRateSparklineProps) {
  return (
    <div role="img" aria-label={ariaLabel} className="h-14 w-full">
      <MarketRateSparklineChart {...chartProps} />
    </div>
  );
}
