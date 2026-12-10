import { format, parseISO, subMonths } from 'date-fns';

import type {
  DataSource,
  IsoDate,
  LoanKind,
  MarketRateSeries,
  MortgageRatesSnapshot,
} from '../domain/contract.ts';
import { deriveBankDisclosureTable } from '../domain/disclosures.ts';
import { ECOS_MARKET_INDICATORS } from '../domain/ecos.ts';
import type { CollectedMarketSeries } from '../domain/ecos.ts';
import { DISCLOSURE_BASIS } from '../domain/finlife.ts';
import type { DisclosedRatesByLoan } from '../domain/finlife.ts';
import { deriveMarketSeries } from '../domain/observations.ts';

const DISCLOSURE_SOURCES: Record<LoanKind, DataSource> = {
  mortgage: {
    id: 'fss-finlife-mortgage',
    name: '금융감독원 금융상품통합비교공시',
    url: 'https://finlife.fss.or.kr/finlife/ldng/houseMrtg/list.do?menuNo=700007',
    isSample: false,
  },
  jeonse: {
    id: 'fss-finlife-jeonse',
    name: '금융감독원 금융상품통합비교공시',
    url: 'https://finlife.fss.or.kr/finlife/ldng/lfstsFunds/list.do?menuNo=700008',
    isSample: false,
  },
};

const MARKET_SOURCE: DataSource = {
  id: 'bok-ecos',
  name: '한국은행 경제통계시스템(ECOS)',
  url: 'https://ecos.bok.or.kr/',
  isSample: false,
};

/** 화면 추이에 쓰는 기간 */
const TREND_MONTHS = 3;

export interface CollectedRates {
  disclosures: DisclosedRatesByLoan;
  market: CollectedMarketSeries;
}

function buildMarket(
  market: CollectedMarketSeries,
  today: IsoDate
): MarketRateSeries[] | null {
  const since = format(subMonths(parseISO(today), TREND_MONTHS), 'yyyy-MM-dd');
  const series = ECOS_MARKET_INDICATORS.flatMap(({ itemCode, name }) => {
    const all = market[name] ?? [];
    if (all.length === 0) return [];
    const recent = all.filter(({ date }) => date >= since);

    return deriveMarketSeries(
      {
        indicator: {
          id: `ecos-${itemCode}`,
          name,
          description: '한국은행이 매일 공표하는 시장금리(연율 %)',
        },
        unit: 'percent-per-annum',
        source: MARKET_SOURCE,
        // 수집이 3개월 넘게 멈춰도 마지막 확인값과 날짜는 남긴다.
        observations: recent.length ? recent : all.slice(-2),
      },
      today
    );
  });

  return series.length ? series : null;
}

/** 수집해 둔 JSON을 화면 계약으로 바꾼다. */
export function buildCollectedSnapshot(
  { disclosures, market }: CollectedRates,
  today: IsoDate
): MortgageRatesSnapshot {
  const table = (kind: LoanKind) =>
    deriveBankDisclosureTable(
      disclosures[kind].map(row => ({
        ...row,
        source: DISCLOSURE_SOURCES[kind],
      })),
      DISCLOSURE_SOURCES[kind],
      today,
      DISCLOSURE_BASIS[kind]
    );

  return {
    isSampleData: false,
    today,
    market: buildMarket(market, today),
    bankDisclosures: table('mortgage'),
    jeonseDisclosures: table('jeonse'),
  };
}
