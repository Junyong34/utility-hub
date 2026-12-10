import { format, isWeekend, parseISO, subDays, subMonths } from 'date-fns';

import type {
  BankDisclosedRate,
  DataSource,
  IndicatorDefinition,
  IsoDate,
  IsoMonth,
  MarketMaturity,
  MarketObservation,
  MortgageRateType,
  RawMarketSeries,
} from '../domain/contract.ts';

/**
 * 공급처 계약 전 화면 검증용 예시(fixture) 데이터.
 *
 * - 실제 시장 값이 아니다. 값은 기준값에 정해진 파동을 더한 결정적 숫자다.
 * - 은행명은 실제 은행과 혼동되지 않도록 "예시은행 ○"로 둔다.
 * - 기준일은 요청한 날(한국 시간)을 기준으로 거꾸로 만든다. 그래서 정상 시나리오는
 *   언제 열어도 `fresh`, 지연·결측 시나리오는 언제 열어도 각 상태로 보인다.
 */

export const FIXTURE_SCENARIOS = ['normal', 'delayed', 'missing-gap'] as const;

export type FixtureScenario = (typeof FIXTURE_SCENARIOS)[number];

export const DEFAULT_FIXTURE_SCENARIO: FixtureScenario = 'normal';

/** 화면에 보이는 관측 기간(영업일 수) */
const HISTORY_BUSINESS_DAYS = 66;

export const FIXTURE_MARKET_SOURCE: DataSource = {
  id: 'fixture-market',
  name: '예시 데이터(공급처 계약 전)',
  isSample: true,
};

export const FIXTURE_DISCLOSURE_SOURCE: DataSource = {
  id: 'fixture-disclosure',
  name: '예시 데이터(금융감독원 공시 형식)',
  url: 'https://finlife.fss.or.kr/finlife/api/houseMrtgApi/list.do?menuNo=700055',
  isSample: true,
};

export const FIXTURE_INDICATOR: IndicatorDefinition = {
  id: 'bank-debenture-unsecured-aaa',
  name: '금융채Ⅰ(은행채)·무보증·AAA',
  description:
    '은행이 발행한 무보증 AAA 등급 금융채의 시가평가 기준수익률(연율 %). 변동형 주담대는 주로 6개월물, 5년 고정·주기형은 5년물이 기준이 된다.',
};

interface ScenarioShape {
  /** 마지막 관측일이 오늘 전날 영업일에서 몇 영업일 앞인지 */
  latestLagBusinessDays: number;
  /** 과거 구간 중 값이 비는 영업일 위치(오래된 쪽부터 0) */
  gap?: { startIndex: number; length: number };
  /** 은행 공시월이 이번 달에서 몇 달 전인지 */
  disclosureLagMonths: number;
}

/**
 * - normal: 전날 영업일까지 관측, 지난달 공시 → 모두 `fresh`
 * - delayed: 마지막 관측이 4영업일 전, 공시는 3개월 전 → 모두 `delayed`
 * - missing-gap: 과거 6영업일 결측 + 최근 12영업일 미수신, 공시는 5개월 전 → 모두 `missing`
 */
const SCENARIO_SHAPES: Record<FixtureScenario, ScenarioShape> = {
  normal: { latestLagBusinessDays: 0, disclosureLagMonths: 1 },
  delayed: { latestLagBusinessDays: 4, disclosureLagMonths: 3 },
  'missing-gap': {
    latestLagBusinessDays: 12,
    gap: { startIndex: 30, length: 6 },
    disclosureLagMonths: 5,
  },
};

const MATURITY_BASE: Record<MarketMaturity, number> = {
  '6m': 2.78,
  '5y': 3.21,
};

/** 오늘 전날부터 거꾸로 센 평일(오래된 날짜부터 정렬) */
function previousBusinessDays(today: IsoDate, count: number): IsoDate[] {
  const days: IsoDate[] = [];
  let cursor = subDays(parseISO(today), 1);

  while (days.length < count) {
    if (!isWeekend(cursor)) {
      days.push(format(cursor, 'yyyy-MM-dd'));
    }
    cursor = subDays(cursor, 1);
  }

  return days.reverse();
}

function sampleValue(maturity: MarketMaturity, index: number): number {
  const wave =
    0.09 * Math.sin(index / 9 + (maturity === '5y' ? 0.8 : 0)) +
    0.025 * Math.cos(index / 2.5);
  return Number((MATURITY_BASE[maturity] + wave).toFixed(3));
}

function buildObservations(
  maturity: MarketMaturity,
  days: readonly IsoDate[],
  shape: ScenarioShape
): MarketObservation[] {
  const lastValuedIndex = days.length - 1 - shape.latestLagBusinessDays;

  return days.map((date, index) => {
    const inGap =
      shape.gap !== undefined &&
      index >= shape.gap.startIndex &&
      index < shape.gap.startIndex + shape.gap.length;
    const notYetReceived = index > lastValuedIndex;

    return {
      date,
      value: inGap || notYetReceived ? null : sampleValue(maturity, index),
    };
  });
}

function buildMarketSeries(
  maturity: MarketMaturity,
  days: readonly IsoDate[],
  shape: ScenarioShape
): RawMarketSeries {
  const observations = buildObservations(maturity, days, shape);
  const last = observations.findLast(({ value }) => value !== null);

  return {
    indicator: FIXTURE_INDICATOR,
    maturity,
    unit: 'percent-per-annum',
    source: FIXTURE_MARKET_SOURCE,
    // 마지막 관측일을 한 번 더 재수집한 상황: 같은 기준일은 하나로 합쳐져야 한다.
    observations: last ? [...observations, { ...last }] : observations,
  };
}

interface DisclosureSeed {
  bankCode: string;
  bankName: string;
  rateType: MortgageRateType;
  minRate: number;
  maxRate: number;
}

// 은행명 순서와 일부러 다르게 둔다. 화면에서는 은행명 순으로 정렬된다.
const DISCLOSURE_SEEDS: DisclosureSeed[] = [
  {
    bankCode: 'S03',
    bankName: '예시은행 다',
    rateType: 'variable',
    minRate: 3.62,
    maxRate: 5.04,
  },
  {
    bankCode: 'S01',
    bankName: '예시은행 가',
    rateType: 'fixed',
    minRate: 3.71,
    maxRate: 5.12,
  },
  {
    bankCode: 'S05',
    bankName: '예시은행 마',
    rateType: 'fixed',
    minRate: 3.58,
    maxRate: 4.96,
  },
  {
    bankCode: 'S02',
    bankName: '예시은행 나',
    rateType: 'variable',
    minRate: 3.89,
    maxRate: 5.31,
  },
  {
    bankCode: 'S01',
    bankName: '예시은행 가',
    rateType: 'variable',
    minRate: 3.94,
    maxRate: 5.45,
  },
  {
    bankCode: 'S04',
    bankName: '예시은행 라',
    rateType: 'fixed',
    minRate: 3.66,
    maxRate: 5.08,
  },
  {
    bankCode: 'S02',
    bankName: '예시은행 나',
    rateType: 'fixed',
    minRate: 3.75,
    maxRate: 5.18,
  },
  {
    bankCode: 'S03',
    bankName: '예시은행 다',
    rateType: 'fixed',
    minRate: 3.69,
    maxRate: 4.99,
  },
];

function buildDisclosures(
  today: IsoDate,
  shape: ScenarioShape
): BankDisclosedRate[] {
  const month: IsoMonth = format(
    subMonths(parseISO(today), shape.disclosureLagMonths),
    'yyyy-MM'
  );
  const previousMonth: IsoMonth = format(
    subMonths(parseISO(today), shape.disclosureLagMonths + 1),
    'yyyy-MM'
  );

  const current = DISCLOSURE_SEEDS.map(seed => ({
    ...seed,
    disclosureMonth: month,
    source: FIXTURE_DISCLOSURE_SOURCE,
  }));

  return [
    // 이전 공시월 자료: 은행별 최신 공시월만 표에 남아야 한다.
    {
      ...current[1],
      minRate: 3.81,
      maxRate: 5.22,
      disclosureMonth: previousMonth,
    },
    // 정정 전 공시: 같은 은행·유형·공시월의 뒤 공시(정정)가 이겨야 한다.
    { ...current[4], minRate: 4.04, maxRate: 5.55 },
    ...current,
  ];
}

export interface FixtureRawData {
  short: RawMarketSeries;
  long: RawMarketSeries;
  disclosures: BankDisclosedRate[];
}

export function buildFixtureRawData(
  scenario: FixtureScenario,
  today: IsoDate
): FixtureRawData {
  const shape = SCENARIO_SHAPES[scenario];
  const days = previousBusinessDays(today, HISTORY_BUSINESS_DAYS);

  return {
    short: buildMarketSeries('6m', days, shape),
    long: buildMarketSeries('5y', days, shape),
    disclosures: buildDisclosures(today, shape),
  };
}
