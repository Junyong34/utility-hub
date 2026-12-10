import type { ReactNode } from 'react';
import Link from 'next/link';

import { StatTile } from '@/shared/ui/stat-tile';
import { StatusBadge } from '@/shared/ui/status-badge';
import { UpdateStatus } from '@/shared/ui/update-status';
import { cn } from '@/shared/ui/class-names';

import {
  MORTGAGE_RATE_TYPE_LABELS,
  type BankDisclosureTable,
  type DataFreshness,
  type MarketRateSeries,
  type MortgageRatesSnapshot,
} from '../domain/contract.ts';
import {
  formatChangeBp,
  formatDisclosureMonth,
  formatIsoDateDots,
  formatRatePercent,
} from '../domain/formatting.ts';
import { selectMortgageRateSummary } from '../domain/summary.ts';

export const LOAN_CALCULATOR_PATH = '/tools/loan-calculator';

export interface MortgageRatesViewProps {
  snapshot: MortgageRatesSnapshot;
  /** 클라이언트 차트(`MarketRateTrendChart`)를 넣는 자리 */
  trendChart: ReactNode;
}

function SampleDataBanner() {
  return (
    <section
      aria-label="예시 데이터 안내"
      className="rounded-xl border border-amber-700/30 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100"
    >
      <p className="flex flex-wrap items-center gap-2 font-semibold">
        <StatusBadge tone="warning">예시 데이터</StatusBadge>
        실제 금리가 아닙니다
      </p>
      <p className="mt-1">
        금리 공급처 계약 전이라 화면 확인용 예시 숫자와 가상의 은행(예시은행
        가~마)을 보여드립니다. 실제 자료가 연결되면 이 안내가 사라집니다.
      </p>
    </section>
  );
}

function latestHint(series: MarketRateSeries): string {
  if (series.asOf === null) return '관측값 없음';
  const change = formatChangeBp(series.changeBp);
  return series.freshness === 'fresh'
    ? change
    : `${formatIsoDateDots(series.asOf)} 마지막 확인값 · ${change}`;
}

function LatestMarketRates({ snapshot }: { snapshot: MortgageRatesSnapshot }) {
  const summary = selectMortgageRateSummary(snapshot);
  const { short, long } = snapshot.market;

  return (
    <section aria-labelledby="latest-rates-heading" className="space-y-2">
      <h2 id="latest-rates-heading" className="sr-only">
        금융채 최신 값
      </h2>
      <div className="grid grid-cols-2 gap-2">
        {[short, long].map(series => (
          <StatTile
            key={series.maturity}
            label={series.maturityLabel}
            value={formatRatePercent(series.latestValue, 3)}
            hint={latestHint(series)}
            className="rounded-xl bg-card"
          />
        ))}
      </div>
      <UpdateStatus
        freshness={summary.freshness}
        asOfLabel={
          summary.asOf
            ? `기준일 ${formatIsoDateDots(summary.asOf)}`
            : '기준일 없음'
        }
        source={short.source.name}
        note={`${short.indicator.name} · 연율(%) · 오늘 값은 장 마감 뒤 공시되어 보통 전 영업일 값이 최신입니다.`}
      />
    </section>
  );
}

function MarketFreshnessNotice({
  freshness,
  asOf,
}: {
  freshness: DataFreshness;
  asOf: string | null;
}) {
  if (freshness === 'fresh') return null;

  const isDelayed = freshness === 'delayed';
  const lastConfirmed = asOf
    ? `${formatIsoDateDots(asOf)} 확인값을 보여드립니다.`
    : '확인된 관측값이 없습니다.';

  return (
    <section
      role="status"
      data-freshness={freshness}
      className={cn(
        'rounded-xl px-4 py-3 text-sm leading-6',
        isDelayed
          ? 'bg-amber-50 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100'
          : 'border border-hairline-strong bg-muted text-foreground'
      )}
    >
      <p className="font-semibold">
        {isDelayed ? '갱신 지연' : '최근 자료 없음'}
      </p>
      <p>
        {isDelayed
          ? `최근 영업일 값을 아직 받지 못했습니다. ${lastConfirmed}`
          : `최근 2주 넘게 값을 받지 못해 현재 금리로 볼 수 없습니다. ${lastConfirmed}`}
      </p>
    </section>
  );
}

function TrendSection({ trendChart }: { trendChart: ReactNode }) {
  return (
    <section
      aria-labelledby="trend-heading"
      className="rounded-2xl border border-hairline-soft bg-card p-4"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="trend-heading" className="text-base font-bold">
          추이
        </h2>
        <span className="text-xs text-muted-foreground">최근 약 3개월</span>
      </div>
      <div className="mt-3">{trendChart}</div>
    </section>
  );
}

function BankDisclosureSection({ table }: { table: BankDisclosureTable }) {
  const monthLabel = table.latestDisclosureMonth
    ? `${formatDisclosureMonth(table.latestDisclosureMonth)} 공시`
    : '공시 없음';

  return (
    <section aria-labelledby="bank-disclosure-heading" className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="bank-disclosure-heading" className="text-lg font-bold">
          은행별 공시 금리
        </h2>
        <span className="text-xs text-muted-foreground">{monthLabel}</span>
      </div>
      <p className="text-sm leading-6 text-muted-foreground">
        은행이 공시한 최저·최고금리를 은행명 순으로 그대로 보여줍니다. 순위나
        추천이 아닙니다.
      </p>
      <UpdateStatus
        freshness={table.freshness}
        asOfLabel={monthLabel}
        source={table.source.name}
      />
      {table.rows.length === 0 ? (
        <p className="rounded-xl border border-hairline-soft bg-card px-4 py-6 text-center text-sm text-muted-foreground">
          표시할 공시 자료가 없습니다.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-hairline-soft bg-card">
          <table className="w-full border-collapse text-sm whitespace-nowrap tabular-nums">
            <caption className="sr-only">
              은행별 주택담보대출 공시 금리(은행명 순)
            </caption>
            <thead>
              <tr className="bg-surface text-xs text-muted-foreground">
                <th scope="col" className="px-3 py-2.5 text-left font-medium">
                  은행
                </th>
                <th scope="col" className="px-2 py-2.5 text-left font-medium">
                  금리 유형
                </th>
                <th scope="col" className="px-2 py-2.5 text-right font-medium">
                  최저
                </th>
                <th scope="col" className="px-2 py-2.5 text-right font-medium">
                  최고
                </th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">
                  공시월
                </th>
              </tr>
            </thead>
            <tbody>
              {table.rows.map(row => (
                <tr
                  key={`${row.bankCode}-${row.rateType}-${row.disclosureMonth}`}
                  className="border-t border-hairline-soft"
                >
                  <th scope="row" className="px-3 py-3 text-left font-medium">
                    {row.bankName}
                  </th>
                  <td className="px-2 py-3 text-muted-foreground">
                    {MORTGAGE_RATE_TYPE_LABELS[row.rateType]}
                  </td>
                  <td className="px-2 py-3 text-right">
                    {formatRatePercent(row.minRate)}
                  </td>
                  <td className="px-2 py-3 text-right">
                    {formatRatePercent(row.maxRate)}
                  </td>
                  <td className="px-3 py-3 text-right text-muted-foreground">
                    {formatDisclosureMonth(row.disclosureMonth)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs leading-5 text-muted-foreground">
        출처 {table.source.name}
        {table.source.url ? (
          <>
            {' · '}
            <a
              href={table.source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-primary"
            >
              공시 원문(금융감독원)
            </a>
          </>
        ) : null}
        {' · '}실제 적용 금리는 소득·담보·거래 조건에 따라 다릅니다.
      </p>
    </section>
  );
}

function RepaymentCallToAction() {
  return (
    <section className="rounded-2xl bg-ink p-4 text-surface">
      <h2 className="text-[15px] font-bold">이 금리면 매달 얼마?</h2>
      <p className="mt-1.5 text-sm leading-5 opacity-80">
        대출 계산기에서 금리를 직접 입력해 월 상환액을 확인하세요. 이 페이지의
        값은 자동으로 들어가지 않습니다.
      </p>
      <Link
        href={LOAN_CALCULATOR_PATH}
        className="mt-3 flex h-11 items-center justify-center rounded-lg bg-primary text-[15px] font-bold text-ink transition-opacity hover:opacity-90 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        월 상환액 계산하기
      </Link>
    </section>
  );
}

function Disclaimer() {
  return (
    <section
      aria-label="이용 안내"
      className="rounded-xl border border-hairline-soft bg-card px-4 py-3 text-xs leading-5 text-muted-foreground"
    >
      <p>
        이 페이지는 금융상품 비교·추천 서비스가 아닙니다. 시장 금리 지표와
        은행이 공시한 금리를 출처·기준일과 함께 보여줄 뿐이며, 특정 상품의
        가입을 권유하지 않습니다.
      </p>
      <p className="mt-1">
        실제 대출 금리와 한도는 금융회사 심사와 개인 조건에 따라 정해집니다.
        대출을 결정하기 전에 해당 금융회사에서 직접 확인하세요.
      </p>
    </section>
  );
}

export function MortgageRatesView({
  snapshot,
  trendChart,
}: MortgageRatesViewProps) {
  const summary = selectMortgageRateSummary(snapshot);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 px-5 pt-6 pb-16 sm:pt-10">
      <header className="space-y-1.5">
        <h1 className="text-[22px] leading-8 font-bold sm:text-2xl">
          주담대 금리의 기준, 금융채
        </h1>
        <p className="text-sm leading-6 text-muted-foreground">
          변동형은 주로 6개월물, 5년 고정·주기형은 5년물이 은행 주택담보대출
          금리에 반영됩니다.
        </p>
      </header>
      {snapshot.isSampleData ? <SampleDataBanner /> : null}
      <LatestMarketRates snapshot={snapshot} />
      <MarketFreshnessNotice
        freshness={summary.freshness}
        asOf={summary.asOf}
      />
      <TrendSection trendChart={trendChart} />
      <BankDisclosureSection table={snapshot.bankDisclosures} />
      <RepaymentCallToAction />
      <Disclaimer />
    </div>
  );
}
