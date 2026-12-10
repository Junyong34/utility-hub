/**
 * 대출 금리 화면이 서버 adapter에서 받는 계약.
 *
 * - 시장 지표: 지표별 일별 관측값. 수집한 자료가 없으면 null
 * - 은행 공시: 은행·상환방식·금리 유형·공시월로 식별하는 공시 최저·최고금리
 *
 * 금리는 모두 연율(%) 값이다. 검증용 예시(fixture) 자료이면 `isSampleData`가 true다.
 * 순위·추천·금리순 정렬 정보는 계약에 두지 않는다.
 */

/** `YYYY-MM-DD` (한국 시간 기준 날짜) */
export type IsoDate = string;

/** `YYYY-MM` 공시월 */
export type IsoMonth = string;

export type DataFreshness = 'fresh' | 'delayed' | 'missing';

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
  /** 원자료의 항목 이름. 화면에 그대로 쓴다. 예: 국고채(5년) */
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
  unit: AnnualizedRateUnit;
  source: DataSource;
  observations: MarketObservation[];
}

/** 화면이 소비하는 파생 정보까지 포함한 시장 지표 */
export interface MarketRateSeries extends RawMarketSeries {
  /** 값이 있는 마지막 관측 기준일. 관측값이 하나도 없으면 null */
  asOf: IsoDate | null;
  latestValue: number | null;
  /** 직전 관측값 대비 변화(bp). 비교할 값이 없으면 null */
  changeBp: number | null;
  freshness: DataFreshness;
  missingRanges: MissingRange[];
}

export type MortgageRateType = 'fixed' | 'variable';

/** 분할상환 · 만기일시상환 */
export type RepaymentType = 'installment' | 'bullet';

export type LoanKind = 'mortgage' | 'jeonse';

export interface BankDisclosedRate {
  /** 공시 원천의 금융회사 코드 */
  bankCode: string;
  bankName: string;
  repaymentType: RepaymentType;
  rateType: MortgageRateType;
  /** 공시 최저금리(연 %) */
  minRate: number;
  /** 공시 최고금리(연 %) */
  maxRate: number;
  disclosureMonth: IsoMonth;
  source: DataSource;
}

export interface BankDisclosureTable {
  /** 은행 묶음 순(`bank-groups.ts`). 금리순 정렬·순위 없음 */
  rows: BankDisclosedRate[];
  latestDisclosureMonth: IsoMonth | null;
  freshness: DataFreshness;
  source: DataSource;
  /** 여러 상품을 묶은 기준. 화면에 그대로 노출한다. */
  basis: string;
}

export interface MortgageRatesSnapshot {
  /** 검증용 예시 데이터이면 true */
  isSampleData: boolean;
  /** 신선도 판단에 쓴 오늘 날짜(한국 시간) */
  today: IsoDate;
  /** 수집한 시장 지표가 없으면 null */
  market: MarketRateSeries[] | null;
  /** 주택담보대출 */
  bankDisclosures: BankDisclosureTable;
  /** 전세자금대출 */
  jeonseDisclosures: BankDisclosureTable;
}

/** 홈 "금리 요약" 카드용 축약 계약 */
export interface MortgageRateSummaryItem {
  id: string;
  label: string;
  value: number | null;
  changeBp: number | null;
  asOf: IsoDate | null;
  freshness: DataFreshness;
}

/** 한 대출 종류에서 은행들이 공시한 금리의 전체 범위 */
export interface DisclosureRangeSummary {
  id: LoanKind;
  label: string;
  /** 범위를 낸 상환방식 */
  repaymentType: RepaymentType;
  bankCount: number;
  /** 공시가 없으면 null */
  range: { minRate: number; maxRate: number } | null;
  latestDisclosureMonth: IsoMonth | null;
}

export interface MarketRateSummary {
  items: MortgageRateSummaryItem[];
  /** 지표 중 가장 늦은 상태 (missing > delayed > fresh) */
  freshness: DataFreshness;
  /** 지표별 기준일 중 가장 이른 날짜 */
  asOf: IsoDate | null;
  sourceName: string;
}

export interface MortgageRateSummary {
  isSampleData: boolean;
  market: MarketRateSummary | null;
  disclosures: {
    items: [DisclosureRangeSummary, DisclosureRangeSummary];
    freshness: DataFreshness;
    sourceName: string;
  };
}

export const MORTGAGE_RATE_TYPE_LABELS: Record<MortgageRateType, string> = {
  fixed: '고정',
  variable: '변동',
};

export const REPAYMENT_TYPE_LABELS: Record<RepaymentType, string> = {
  installment: '분할상환',
  bullet: '만기일시상환',
};

/** 대출 종류마다 가장 많은 은행이 공시하는 상환방식. 처음 보여주는 값이다. */
export const DEFAULT_REPAYMENT_TYPE: Record<LoanKind, RepaymentType> = {
  mortgage: 'installment',
  jeonse: 'bullet',
};

export const MORTGAGE_RATES_PATH = '/mortgage-rates';
