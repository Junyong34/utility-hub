import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildMarketChartRows,
  findChartGapRanges,
  deriveMarketSeries,
  findMissingRanges,
  upsertObservations,
} from './observations.ts';

const source = { id: 'sample', name: '예시', isSample: true };
const indicator = { id: 'kbb1-aaa', name: '금융채Ⅰ', description: '' };

test('recollected_observation_replaces_same_date_value_without_duplicates', () => {
  assert.deepEqual(
    upsertObservations(
      [
        { date: '2026-12-08', value: 3.1 },
        { date: '2026-12-07', value: 3.0 },
      ],
      [{ date: '2026-12-08', value: 3.2 }]
    ),
    [
      { date: '2026-12-07', value: 3.0 },
      { date: '2026-12-08', value: 3.2 },
    ]
  );
});

test('missing_ranges_cover_consecutive_null_observations', () => {
  assert.deepEqual(
    findMissingRanges([
      { date: '2026-12-01', value: null },
      { date: '2026-12-02', value: 3 },
      { date: '2026-12-03', value: null },
      { date: '2026-12-04', value: null },
      { date: '2026-12-07', value: 3 },
      { date: '2026-12-08', value: null },
    ]),
    [
      { start: '2026-12-01', end: '2026-12-01' },
      { start: '2026-12-03', end: '2026-12-04' },
      { start: '2026-12-08', end: '2026-12-08' },
    ]
  );
});

test('derived_series_reports_last_valued_date_and_change_skipping_trailing_nulls', () => {
  const series = deriveMarketSeries(
    {
      indicator,
      maturity: '5y',
      unit: 'percent-per-annum',
      source,
      observations: [
        { date: '2026-12-07', value: 3.4 },
        { date: '2026-12-08', value: 3.425 },
        { date: '2026-12-09', value: null },
      ],
    },
    '2026-12-10'
  );

  assert.deepEqual(
    {
      asOf: series.asOf,
      latestValue: series.latestValue,
      changeBp: series.changeBp,
      freshness: series.freshness,
      missingRanges: series.missingRanges,
      maturityLabel: series.maturityLabel,
    },
    {
      asOf: '2026-12-08',
      latestValue: 3.425,
      changeBp: 3,
      freshness: 'fresh',
      missingRanges: [{ start: '2026-12-09', end: '2026-12-09' }],
      maturityLabel: '금융채 5년',
    }
  );
});

test('derived_series_is_missing_with_no_latest_value_when_all_observations_are_null', () => {
  const series = deriveMarketSeries(
    {
      indicator,
      maturity: '6m',
      unit: 'percent-per-annum',
      source,
      observations: [{ date: '2026-12-09', value: null }],
    },
    '2026-12-10'
  );

  assert.deepEqual(
    [series.asOf, series.latestValue, series.changeBp, series.freshness],
    [null, null, null, 'missing']
  );
});

test('chart_rows_keep_nulls_and_fill_dates_present_in_only_one_series', () => {
  assert.deepEqual(
    buildMarketChartRows(
      [
        { date: '2026-12-08', value: 3.0 },
        { date: '2026-12-09', value: null },
      ],
      [{ date: '2026-12-09', value: 3.4 }]
    ),
    [
      { date: '2026-12-08', short: 3.0, long: null },
      { date: '2026-12-09', short: null, long: 3.4 },
    ]
  );
});

test('chart_gap_ranges_include_only_dates_where_both_maturities_are_missing', () => {
  assert.deepEqual(
    findChartGapRanges([
      { date: '2026-12-03', short: null, long: 3.4 },
      { date: '2026-12-04', short: null, long: null },
      { date: '2026-12-07', short: null, long: null },
      { date: '2026-12-08', short: 3.0, long: 3.41 },
    ]),
    [{ start: '2026-12-04', end: '2026-12-07' }]
  );
});
