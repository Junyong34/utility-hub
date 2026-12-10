import { MARKET_MATURITY_LABELS } from './contract.ts';
import type {
  IsoDate,
  MarketObservation,
  MarketRateSeries,
  MissingRange,
  RawMarketSeries,
} from './contract.ts';
import { resolveMarketFreshness } from './freshness.ts';
import type { MarketFreshnessOptions } from './freshness.ts';

/**
 * 같은 기준일 관측값은 하나만 남긴다. 나중에 들어온 값(재수집)이 이긴다.
 * 결과는 기준일 오름차순이다.
 */
export function upsertObservations(
  existing: readonly MarketObservation[],
  incoming: readonly MarketObservation[] = []
): MarketObservation[] {
  const byDate = new Map<IsoDate, MarketObservation>();

  for (const observation of [...existing, ...incoming]) {
    byDate.set(observation.date, {
      date: observation.date,
      value: observation.value,
    });
  }

  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** 값이 null인 연속 관측 구간 (오름차순 관측값 기준) */
export function findMissingRanges(
  observations: readonly MarketObservation[]
): MissingRange[] {
  const ranges: MissingRange[] = [];
  let current: MissingRange | null = null;

  for (const { date, value } of observations) {
    if (value === null) {
      if (current) {
        current.end = date;
      } else {
        current = { start: date, end: date };
      }
    } else if (current) {
      ranges.push(current);
      current = null;
    }
  }

  if (current) {
    ranges.push(current);
  }

  return ranges;
}

function lastTwoValued(
  observations: readonly MarketObservation[]
): MarketObservation[] {
  const valued: MarketObservation[] = [];

  for (let index = observations.length - 1; index >= 0; index -= 1) {
    if (observations[index].value !== null) {
      valued.push(observations[index]);
      if (valued.length === 2) break;
    }
  }

  return valued;
}

/**
 * %p 차이를 bp 정수로 반올림한다. 3.425 − 3.4 같은 부동소수 오차(2.4999…)가
 * 반올림 방향을 바꾸지 않도록 소수 6자리에서 먼저 정리한다.
 */
function toRoundedBasisPoints(differencePercent: number): number {
  return Math.round(Number((differencePercent * 100).toFixed(6)));
}

/** 원자료에 기준일·최신 값·변화폭·신선도·결측 구간을 붙인다. */
export function deriveMarketSeries(
  raw: RawMarketSeries,
  today: IsoDate,
  options: MarketFreshnessOptions = {}
): MarketRateSeries {
  const observations = upsertObservations(raw.observations);
  const [latest, previous] = lastTwoValued(observations);
  const asOf = latest?.date ?? null;
  const latestValue = latest?.value ?? null;
  const changeBp =
    latest?.value != null && previous?.value != null
      ? toRoundedBasisPoints(latest.value - previous.value)
      : null;

  return {
    ...raw,
    observations,
    maturityLabel: MARKET_MATURITY_LABELS[raw.maturity],
    asOf,
    latestValue,
    changeBp,
    freshness: resolveMarketFreshness(asOf, today, options),
    missingRanges: findMissingRanges(observations),
  };
}

export interface MarketChartRow {
  date: IsoDate;
  short: number | null;
  long: number | null;
}

/**
 * 두 만기를 기준일로 합친 차트 행. 한쪽에만 있는 기준일은 다른 쪽을 null로 둔다.
 * null은 차트에서 잇지 않는 빈 구간이다.
 */
export function buildMarketChartRows(
  short: readonly MarketObservation[],
  long: readonly MarketObservation[]
): MarketChartRow[] {
  const rows = new Map<IsoDate, MarketChartRow>();
  const row = (date: IsoDate) => {
    let existing = rows.get(date);
    if (!existing) {
      existing = { date, short: null, long: null };
      rows.set(date, existing);
    }
    return existing;
  };

  for (const { date, value } of short) row(date).short = value;
  for (const { date, value } of long) row(date).long = value;

  return [...rows.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** 두 만기 모두 값이 없는 기준일 구간. 차트에 "관측값 없음" 영역으로 표시한다. */
export function findChartGapRanges(
  rows: readonly MarketChartRow[]
): MissingRange[] {
  return findMissingRanges(
    rows.map(({ date, short, long }) => ({ date, value: short ?? long }))
  );
}
