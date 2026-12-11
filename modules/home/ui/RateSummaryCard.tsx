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
import { cn } from '@/shared/ui/class-names';
import { StatTile } from '@/shared/ui/stat-tile';
import { StatusBadge } from '@/shared/ui/status-badge';
import { UpdateStatus } from '@/shared/ui/update-status';

export interface RateSummaryCardProps {
  summary: MortgageRateSummary;
  variant?: 'default' | 'hero';
  className?: string;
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
      <div className="grid grid-cols-2 gap-2.5">
        {market.items.map(item => (
          <StatTile
            key={item.id}
            href={MORTGAGE_RATES_PATH}
            label={item.label}
            value={formatRatePercent(item.value, 3)}
            hint={
              item.asOf === null ? '관측값 없음' : formatChangeBp(item.changeBp)
            }
            className="bg-surface/70"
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
  const month = disclosures.items[0]?.latestDisclosureMonth;

  return (
    <>
      {axis ? (
        <ul className="divide-y divide-hairline-soft">
          {disclosures.items.map((item, index) =>
            item.range ? (
              <li key={item.id} className="py-3 first:pt-1 last:pb-1">
                <p className="mb-1.5 flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-foreground">
                    {item.label}
                  </span>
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
export function RateSummaryCard({
  summary,
  variant = 'default',
  className,
}: RateSummaryCardProps) {
  const isHero = variant === 'hero';

  return (
    <section
      aria-labelledby="home-rate-summary-title"
      className={cn(
        'rounded-xl border bg-card text-card-foreground',
        isHero
          ? 'border-hairline p-5 shadow-subtle sm:p-6'
          : 'border-hairline-soft p-4 shadow-subtle',
        className
      )}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="home-rate-summary-title"
            className="text-lg font-bold tracking-tight text-foreground"
          >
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

        <div className="border-t border-hairline-soft pt-3.5">
          <Link
            href={MORTGAGE_RATES_PATH}
            className="group inline-flex w-full items-center justify-between gap-2 text-sm font-semibold text-foreground transition-colors hover:text-primary-deep focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none dark:hover:text-primary"
          >
            <span>은행별 공시 금리 보기</span>
            <ArrowRightIcon
              aria-hidden="true"
              className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary-deep dark:group-hover:text-primary"
            />
          </Link>
        </div>
      </div>
    </section>
  );
}
