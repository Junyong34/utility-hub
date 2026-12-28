import type { ReactNode } from 'react';
import Link from 'next/link';
import { ExternalLinkIcon } from 'lucide-react';

import { StatusBadge } from '@/shared/ui/status-badge';
import { UpdateStatus } from '@/shared/ui/update-status';
import { cn } from '@/shared/ui/class-names';
import { pageContainerClassName } from '@/shared/ui/page-container';

import {
  type DataFreshness,
  type MarketRateSeries,
  type MortgageRatesSnapshot,
} from '../domain/contract.ts';
import {
  formatChangeBp,
  formatIsoDateDots,
  formatRatePercent,
} from '../domain/formatting.ts';
import { summarizeMarketRates } from '../domain/summary.ts';

export const LOAN_CALCULATOR_PATH = '/tools/loan-calculator';

/**
 * 신한은행 금리안내의 "주요시장금리". 로그인 없이 금융채 6개월~10년 금리가 바로 나온다.
 * 주소가 은행 화면 파일 경로라 사이트 개편 때 바뀔 수 있다.
 */
const BANK_BOND_RATES_URL =
  'https://www.shinhan.com/comjsp/popup.jsp?w2xPath=/hpe/customer/CS08/CS08017RP01.xml';

export interface MortgageRatesViewProps {
  snapshot: MortgageRatesSnapshot;
  /** 은행별 금리 비교(`BankRateExplorer`)를 넣는 자리 */
  bankRates: ReactNode;
  /** 지표 하나의 추이 그래프(`MarketRateSparkline`)를 그린다. */
  renderTrend: (series: MarketRateSeries) => ReactNode;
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
        화면 확인용 예시 숫자와 가상의 은행(예시은행 가~마)입니다.
      </p>
    </section>
  );
}

function latestHint({ asOf, changeBp }: MarketRateSeries): string {
  return asOf === null
    ? '관측값 없음'
    : `${formatIsoDateDots(asOf)} · ${formatChangeBp(changeBp)}`;
}

function MarketIndicatorCard({
  series,
  trend,
}: {
  series: MarketRateSeries;
  trend: ReactNode;
}) {
  return (
    <li className="min-w-0 rounded-xl border border-hairline-soft bg-card p-3">
      <h3 className="text-xs font-medium text-muted-foreground">
        {series.indicator.name}
      </h3>
      <p className="text-xl leading-tight font-semibold tabular-nums">
        {formatRatePercent(series.latestValue, 3)}
      </p>
      <p className="text-xs text-muted-foreground">{latestHint(series)}</p>
      <div className="mt-2">{trend}</div>
    </li>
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

function MarketIndicators({
  market,
  renderTrend,
}: {
  market: MarketRateSeries[];
  renderTrend: MortgageRatesViewProps['renderTrend'];
}) {
  const { freshness, asOf, sourceName } = summarizeMarketRates(market);
  const hasGap = market.some(({ missingRanges }) => missingRanges.length > 0);

  return (
    <>
      <MarketFreshnessNotice freshness={freshness} asOf={asOf} />
      <ul
        aria-label="시장 금리 지표"
        className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 lg:grid-cols-4"
      >
        {market.map(series => (
          <MarketIndicatorCard
            key={series.indicator.id}
            series={series}
            trend={renderTrend(series)}
          />
        ))}
      </ul>
      <UpdateStatus
        freshness={freshness}
        asOfLabel={asOf ? `기준일 ${formatIsoDateDots(asOf)}` : '기준일 없음'}
        source={sourceName}
        note={`연율(%) · 선은 최근 약 3개월 추이${
          hasGap ? ' · 회색 구간은 관측값 없음' : ''
        }`}
      />
    </>
  );
}

function MarketSection({
  market,
  renderTrend,
}: {
  market: MarketRateSeries[] | null;
  renderTrend: MortgageRatesViewProps['renderTrend'];
}) {
  return (
    <section aria-labelledby="market-heading" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl space-y-1.5">
          <h2 id="market-heading" className="text-base font-bold">
            시장 금리 지표
          </h2>
          <p className="text-sm leading-6 text-muted-foreground">
            금융채(은행채 AAA)는 은행 대출 기준금리로 쓰이는 시장금리라 은행 간
            차이가 거의 없습니다. 만기별 금융채 금리는 신한은행이 공시한 값으로
            확인할 수 있습니다.
          </p>
        </div>
        <a
          href={BANK_BOND_RATES_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 shrink-0 items-center gap-1 self-start text-sm font-semibold text-primary-text hover:underline sm:self-auto"
        >
          신한은행 시장금리에서 금융채 금리 보기
          <ExternalLinkIcon aria-hidden="true" className="size-4" />
          <span className="sr-only">(새 창)</span>
        </a>
      </div>
      {market ? (
        <MarketIndicators market={market} renderTrend={renderTrend} />
      ) : (
        <div className="rounded-xl border border-hairline-soft bg-card px-4 py-3 text-sm leading-6">
          <p className="font-semibold">시장 지표 준비 중</p>
          <p className="text-muted-foreground">
            CD(91일)·산금채(1년)·국고채(3년·5년) 금리는 자료를 연결한 뒤
            보여드립니다.
          </p>
        </div>
      )}
    </section>
  );
}

function RepaymentCallToAction() {
  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-ink p-5 text-surface sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <div className="space-y-1.5">
        <h2 className="text-[15px] font-bold sm:text-base">
          이 금리면 매달 얼마?
        </h2>
        <p className="text-sm leading-5 opacity-80">
          대출 계산기에서 금리를 직접 입력해 월 상환액을 확인하세요. 이 페이지의
          값은 자동으로 들어가지 않습니다.
        </p>
      </div>
      <Link
        href={LOAN_CALCULATOR_PATH}
        className="flex h-11 w-full items-center justify-center rounded-lg bg-primary-action px-5 text-[15px] font-bold text-on-primary-action transition-colors hover:bg-primary-action-active focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none sm:w-auto sm:shrink-0"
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
  bankRates,
  renderTrend,
}: MortgageRatesViewProps) {
  return (
    <div
      className={pageContainerClassName(
        'wide',
        'flex flex-col gap-8 lg:gap-10'
      )}
    >
      <header className="space-y-1.5">
        <h1 className="text-[1.45rem] leading-tight font-bold tracking-tight text-foreground sm:text-3xl">
          은행별 주택담보대출·전세자금대출 금리
        </h1>
        <p className="max-w-[44rem] text-sm leading-6 text-muted-foreground">
          은행이 공시한 최저·최고금리를 한눈에 비교하세요.
        </p>
      </header>
      {snapshot.isSampleData ? <SampleDataBanner /> : null}
      {bankRates}
      <MarketSection market={snapshot.market} renderTrend={renderTrend} />
      <RepaymentCallToAction />
      <Disclaimer />
    </div>
  );
}
