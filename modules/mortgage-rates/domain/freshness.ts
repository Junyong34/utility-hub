import {
  addDays,
  differenceInCalendarMonths,
  format,
  isWeekend,
  parseISO,
} from 'date-fns';

import type { DataFreshness, IsoDate, IsoMonth } from './contract.ts';

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** 서버 시간대와 무관하게 한국 시간 기준 날짜(`YYYY-MM-DD`)를 구한다. */
export function toKstIsoDate(instant: Date): IsoDate {
  return new Date(instant.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

/**
 * 시장 지표 신선도 기준 (영업일 = 주말과 `nonBusinessDates`를 뺀 날)
 *
 * 기준일(asOf) 다음 날부터 오늘 전날까지의 영업일 중 값이 오지 않은 날 수를 센다.
 * 오늘 값은 장 마감 뒤 공시되므로 오늘은 세지 않는다.
 *
 * - 0~2일: `fresh` — 다음 날 아침 공시 지연과 평일 공휴일 하루를 공휴일 달력 없이도 허용한다.
 * - 3~10일: `delayed` — 마지막 확인값과 날짜를 함께 보여준다.
 * - 11일 이상 또는 관측값 없음: `missing` — 현재 값으로 볼 수 없다.
 *
 * 설·추석처럼 평일 휴일이 3일 이상 이어지는 기간은 공휴일 달력을 `nonBusinessDates`로
 * 넘기지 않으면 `delayed`로 표시된다. 마지막 확인일이 함께 나오므로 사실과 어긋나지 않는다.
 */
export const MARKET_DELAY_TOLERANCE_BUSINESS_DAYS = 2;
export const MARKET_MISSING_AFTER_BUSINESS_DAYS = 10;

export interface MarketFreshnessOptions {
  /** 주말 외 휴장일(`YYYY-MM-DD`) */
  nonBusinessDates?: ReadonlySet<IsoDate>;
}

export function countUnpublishedBusinessDays(
  asOf: IsoDate,
  today: IsoDate,
  options: MarketFreshnessOptions = {}
): number {
  const holidays = options.nonBusinessDates;
  const end = parseISO(today);
  let cursor = addDays(parseISO(asOf), 1);
  let count = 0;

  while (cursor < end) {
    const key = format(cursor, 'yyyy-MM-dd');
    if (!isWeekend(cursor) && !holidays?.has(key)) {
      count += 1;
    }
    cursor = addDays(cursor, 1);
  }

  return count;
}

export function resolveMarketFreshness(
  asOf: IsoDate | null,
  today: IsoDate,
  options: MarketFreshnessOptions = {}
): DataFreshness {
  if (asOf === null) {
    return 'missing';
  }

  const unpublished = countUnpublishedBusinessDays(asOf, today, options);

  if (unpublished <= MARKET_DELAY_TOLERANCE_BUSINESS_DAYS) {
    return 'fresh';
  }

  return unpublished <= MARKET_MISSING_AFTER_BUSINESS_DAYS
    ? 'delayed'
    : 'missing';
}

/**
 * 은행 공시 신선도 기준 (월 단위 공시)
 *
 * - 이번 달 또는 지난달 공시: `fresh`
 * - 2~3개월 전 공시: `delayed`
 * - 그보다 오래됐거나 공시 없음: `missing`
 */
export const DISCLOSURE_FRESH_MONTHS = 1;
export const DISCLOSURE_MISSING_AFTER_MONTHS = 3;

export function resolveDisclosureFreshness(
  latestMonth: IsoMonth | null,
  today: IsoDate
): DataFreshness {
  if (latestMonth === null) {
    return 'missing';
  }

  const months = differenceInCalendarMonths(
    parseISO(today),
    parseISO(`${latestMonth}-01`)
  );

  if (months <= DISCLOSURE_FRESH_MONTHS) {
    return 'fresh';
  }

  return months <= DISCLOSURE_MISSING_AFTER_MONTHS ? 'delayed' : 'missing';
}

const FRESHNESS_SEVERITY: Record<DataFreshness, number> = {
  fresh: 0,
  delayed: 1,
  missing: 2,
};

/** 여러 자료 중 가장 나쁜 상태 */
export function worstFreshness(values: DataFreshness[]): DataFreshness {
  return values.reduce<DataFreshness>(
    (worst, value) =>
      FRESHNESS_SEVERITY[value] > FRESHNESS_SEVERITY[worst] ? value : worst,
    'fresh'
  );
}
