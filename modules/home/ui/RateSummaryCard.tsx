import Link from 'next/link';
import { ArrowRightIcon } from 'lucide-react';

import {
  MORTGAGE_RATES_PATH,
  REPAYMENT_TYPE_LABELS,
  buildRateAxis,
  formatChangeBp,
  formatDisclosureMonth,
  formatIsoDateDots,
  formatRatePercent,
  type MarketRateSummary,
  type MortgageRateSummary,
} from '@/modules/mortgage-rates/public';
import { RateRangeBar } from '@/modules/mortgage-rates/ui';
import { StatTile } from '@/shared/ui/stat-tile';
import { StatusBadge } from '@/shared/ui/status-badge';
import { UpdateStatus } from '@/shared/ui/update-status';

export interface RateSummaryCardProps {
  summary: MortgageRateSummary;
}

function MarketTiles({
  market,
  isSampleData,
}: {
  market: MarketRateSummary;
  isSampleData: boolean;
}) {
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        {market.items.map(item => (
          <StatTile
            key={item.id}
            href={MORTGAGE_RATES_PATH}
            label={item.label}
            value={formatRatePercent(item.value, 3)}
            hint={
              item.asOf === null ? '관측값 없음' : formatChangeBp(item.changeBp)
            }
          />
        ))}
      </div>
      <UpdateStatus
        freshness={market.freshness}
        asOfLabel={
          market.asOf ? `${formatIsoDateDots(market.asOf)} 기준` : undefined
        }
        source={market.sourceName}
        note={
          isSampleData
            ? '화면 확인용 예시 숫자입니다. 실제 금리가 아닙니다.'
            : undefined
        }
      />
    </>
  );
}

function DisclosureRanges({
  disclosures,
}: {
  disclosures: MortgageRateSummary['disclosures'];
}) {
  const axis = buildRateAxis(
    disclosures.items.flatMap(item => item.range ?? [])
  );
  const month = disclosures.items[0].latestDisclosureMonth;

  return (
    <>
      {axis ? (
        <ul className="space-y-3">
          {disclosures.items.map((item, index) =>
            item.range ? (
              <li key={item.id}>
                <p className="mb-1 flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold">{item.label}</span>
                  <span className="text-xs text-muted-foreground">
                    {REPAYMENT_TYPE_LABELS[item.repaymentType]} · 은행{' '}
                    {item.bankCount}곳
                  </span>
                </p>
                <p className="sr-only">
                  {item.range.minRate.toFixed(2)}%에서{' '}
                  {item.range.maxRate.toFixed(2)}%
                </p>
                <RateRangeBar
                  range={item.range}
                  axis={axis}
                  delay={index * 0.1}
                />
              </li>
            ) : null
          )}
        </ul>
      ) : null}
      <UpdateStatus
        freshness={disclosures.freshness}
        asOfLabel={month ? `${formatDisclosureMonth(month)} 공시` : undefined}
        source={disclosures.sourceName}
      />
    </>
  );
}

/** 홈 금리 요약: 시장 지표가 있으면 최신 값을, 없으면 은행 공시 금리 범위를 보여준다. */
export function RateSummaryCard({ summary }: RateSummaryCardProps) {
  return (
    <section
      aria-labelledby="home-rate-summary-title"
      className="space-y-3 rounded-lg border border-hairline-soft bg-card px-4 py-4 shadow-subtle"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="home-rate-summary-title" className="text-lg font-bold">
          {summary.market ? '오늘의 금리 지표' : '은행 공시 금리'}
        </h2>
        {summary.isSampleData ? (
          <StatusBadge tone="warning">예시 데이터</StatusBadge>
        ) : null}
      </div>

      {summary.market ? (
        <MarketTiles
          market={summary.market}
          isSampleData={summary.isSampleData}
        />
      ) : (
        <DisclosureRanges disclosures={summary.disclosures} />
      )}

      <Link
        href={MORTGAGE_RATES_PATH}
        className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
      >
        은행별 공시 금리 보기
        <ArrowRightIcon aria-hidden="true" className="size-4" />
      </Link>
    </section>
  );
}
