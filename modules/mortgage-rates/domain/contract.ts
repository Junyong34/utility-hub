/**
 * 주택담보대출 금리 화면이 서버 adapter에서 받는 계약.
 *
 * - 시장 지표: 금융채Ⅰ(은행채)·무보증·AAA 6개월/5년 관측값
 * - 은행 공시: 은행·금리 유형·공시월로 식별하는 공시 최저·최고금리
 *
 * 금리는 모두 연율(%) 값이다. 공급처가 계약되기 전까지는 예시 데이터만 반환하며,
 * 이때 `isSampleData`가 true다. 순위·추천·금리순 정렬 정보는 계약에 두지 않는다.
 */

/** `YYYY-MM-DD` (한국 시간 기준 날짜) */
export type IsoDate = string;

/** `YYYY-MM` 공시월 */
export type IsoMonth = string;

export type DataFreshness = 'fresh' | 'delayed' | 'missing';

export type MarketMaturity = '6m' | '5y';

/** 연율(%) 단위. 관측값 0.01 = 1bp */
export type AnnualizedRateUnit = 'percent-per-annum';

export interface DataSource {
  id: string;
  /** 화면에 그대로 노출하는 출처명 */
  name: string;
  url?: string;
  /** 예시(fixture) 출처이면 true */
  isSample: boolean;
}

export interface IndicatorDefinition {
  id: string;
  /** 예: 금융채Ⅰ(은행채)·무보증·AAA */
  name: string;
  description: string;
}

export interface MarketObservation {
  date: IsoDate;
  /** 해당 기준일에 관측값이 없으면 null (차트에서 빈 구간) */
  value: number | null;
}

export interface MissingRange {
  start: IsoDate;
  end: IsoDate;
}

/** 공급처·수집기에서 받은 원자료 형태 */
export interface RawMarketSeries {
  indicator: IndicatorDefinition;
  maturity: MarketMaturity;
  unit: AnnualizedRateUnit;
  source: DataSource;
  observations: MarketObservation[];
}

/** 화면이 소비하는 파생 정보까지 포함한 시장 지표 */
export interface MarketRateSeries extends RawMarketSeries {
  maturityLabel: string;
  /** 값이 있는 마지막 관측 기준일. 관측값이 하나도 없으면 null */
  asOf: IsoDate | null;
  latestValue: number | null;
  /** 직전 관측값 대비 변화(bp). 비교할 값이 없으면 null */
  changeBp: number | null;
  freshness: DataFreshness;
  missingRanges: MissingRange[];
}

export type MortgageRateType = 'fixed' | 'variable';

export interface BankDisclosedRate {
  /** 공시 원천의 금융회사 코드 */
  bankCode: string;
  bankName: string;
  rateType: MortgageRateType;
  /** 공시 최저금리(연 %) */
  minRate: number;
  /** 공시 최고금리(연 %) */
  maxRate: number;
  disclosureMonth: IsoMonth;
  source: DataSource;
}

export interface BankDisclosureTable {
  /** 은행명(ko) 순. 금리순 정렬·순위 없음 */
  rows: BankDisclosedRate[];
  latestDisclosureMonth: IsoMonth | null;
  freshness: DataFreshness;
  source: DataSource;
}

export interface MortgageRatesSnapshot {
  /** 예시 데이터이면 true. 실제 공급처 연결 전까지 항상 true */
  isSampleData: boolean;
  /** 신선도 판단에 쓴 오늘 날짜(한국 시간) */
  today: IsoDate;
  market: {
    short: MarketRateSeries;
    long: MarketRateSeries;
  };
  bankDisclosures: BankDisclosureTable;
}

/** 홈 "금리 요약" 카드용 축약 계약 */
export interface MortgageRateSummaryItem {
  maturity: MarketMaturity;
  label: string;
  value: number | null;
  changeBp: number | null;
  asOf: IsoDate | null;
  freshness: DataFreshness;
}

export interface MortgageRateSummary {
  isSampleData: boolean;
  items: [MortgageRateSummaryItem, MortgageRateSummaryItem];
  /** 두 만기 중 더 늦은 상태 (missing > delayed > fresh) */
  freshness: DataFreshness;
  /** 두 만기 기준일 중 더 이른 날짜 */
  asOf: IsoDate | null;
  sourceName: string;
}

export const MARKET_MATURITY_LABELS: Record<MarketMaturity, string> = {
  '6m': '금융채 6개월',
  '5y': '금융채 5년',
};

export const MORTGAGE_RATE_TYPE_LABELS: Record<MortgageRateType, string> = {
  fixed: '고정',
  variable: '변동',
};

export const MORTGAGE_RATES_PATH = '/mortgage-rates';
