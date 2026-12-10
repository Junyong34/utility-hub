import assert from 'node:assert/strict';
import test from 'node:test';

import {
  FIXTURE_SCENARIOS,
  loadMortgageRateSummary,
  loadMortgageRatesSnapshot,
  resolveFixtureScenario,
} from '../../modules/mortgage-rates/server.ts';

// 2026-12-10(목) 12:00 KST
const NOW = new Date('2026-12-10T03:00:00Z');

const ALLOWED_BANK_ROW_KEYS = [
  'bankCode',
  'bankName',
  'disclosureMonth',
  'maxRate',
  'minRate',
  'rateType',
  'source',
];

function freshnessOf(snapshot) {
  return {
    short: snapshot.market.short.freshness,
    long: snapshot.market.long.freshness,
    disclosures: snapshot.bankDisclosures.freshness,
  };
}

test('mortgage_rates_snapshot_is_marked_as_sample_data_in_every_scenario', async () => {
  for (const scenario of FIXTURE_SCENARIOS) {
    const snapshot = await loadMortgageRatesSnapshot({ scenario, now: NOW });

    assert.deepEqual(
      {
        isSampleData: snapshot.isSampleData,
        marketSourceIsSample: snapshot.market.short.source.isSample,
        disclosureSourceIsSample: snapshot.bankDisclosures.source.isSample,
      },
      {
        isSampleData: true,
        marketSourceIsSample: true,
        disclosureSourceIsSample: true,
      },
      scenario
    );
  }
});

test('mortgage_rates_snapshot_describes_both_maturities_with_definition_unit_and_source', async () => {
  const snapshot = await loadMortgageRatesSnapshot({ now: NOW });
  const describe = series => ({
    maturity: series.maturity,
    unit: series.unit,
    indicator: series.indicator.name,
    hasSourceName: series.source.name.length > 0,
  });

  assert.deepEqual(
    [describe(snapshot.market.short), describe(snapshot.market.long)],
    [
      {
        maturity: '6m',
        unit: 'percent-per-annum',
        indicator: '금융채Ⅰ(은행채)·무보증·AAA',
        hasSourceName: true,
      },
      {
        maturity: '5y',
        unit: 'percent-per-annum',
        indicator: '금융채Ⅰ(은행채)·무보증·AAA',
        hasSourceName: true,
      },
    ]
  );
});

test('normal_scenario_is_fresh_with_previous_business_day_as_of', async () => {
  const snapshot = await loadMortgageRatesSnapshot({
    scenario: 'normal',
    now: NOW,
  });

  assert.deepEqual(
    {
      today: snapshot.today,
      asOf: snapshot.market.short.asOf,
      freshness: freshnessOf(snapshot),
      missingRanges: snapshot.market.long.missingRanges,
    },
    {
      today: '2026-12-10',
      asOf: '2026-12-09',
      freshness: { short: 'fresh', long: 'fresh', disclosures: 'fresh' },
      missingRanges: [],
    }
  );
});

test('delayed_scenario_reports_delayed_and_keeps_last_confirmed_value', async () => {
  const snapshot = await loadMortgageRatesSnapshot({
    scenario: 'delayed',
    now: NOW,
  });

  assert.deepEqual(
    {
      freshness: freshnessOf(snapshot),
      asOf: snapshot.market.long.asOf,
      hasLatestValue: snapshot.market.long.latestValue !== null,
    },
    {
      freshness: {
        short: 'delayed',
        long: 'delayed',
        disclosures: 'delayed',
      },
      asOf: '2026-12-03',
      hasLatestValue: true,
    }
  );
});

test('missing_gap_scenario_keeps_null_observations_as_gaps_and_reports_missing', async () => {
  const snapshot = await loadMortgageRatesSnapshot({
    scenario: 'missing-gap',
    now: NOW,
  });
  const nullCount = snapshot.market.short.observations.filter(
    observation => observation.value === null
  ).length;

  assert.deepEqual(
    {
      freshness: freshnessOf(snapshot),
      missingRangeCount: snapshot.market.short.missingRanges.length,
      nullCount,
    },
    {
      freshness: {
        short: 'missing',
        long: 'missing',
        disclosures: 'missing',
      },
      missingRangeCount: 2,
      nullCount: 6 + 12,
    }
  );
});

test('market_observations_have_one_entry_per_date_in_ascending_order', async () => {
  const snapshot = await loadMortgageRatesSnapshot({ now: NOW });
  const dates = snapshot.market.short.observations.map(({ date }) => date);

  assert.deepEqual(dates, [...new Set(dates)].sort());
});

test('bank_disclosures_are_listed_in_bank_name_order_with_disclosure_fields_only', async () => {
  const snapshot = await loadMortgageRatesSnapshot({ now: NOW });
  const rows = snapshot.bankDisclosures.rows;

  assert.deepEqual(
    {
      order: rows.map(row => `${row.bankName} ${row.rateType}`),
      keys: [...new Set(rows.flatMap(row => Object.keys(row).sort().join()))],
      months: [...new Set(rows.map(row => row.disclosureMonth))],
    },
    {
      order: [
        '예시은행 가 fixed',
        '예시은행 가 variable',
        '예시은행 나 fixed',
        '예시은행 나 variable',
        '예시은행 다 fixed',
        '예시은행 다 variable',
        '예시은행 라 fixed',
        '예시은행 마 fixed',
      ],
      keys: [ALLOWED_BANK_ROW_KEYS.join()],
      months: ['2026-11'],
    }
  );
});

test('bank_disclosure_correction_replaces_the_earlier_disclosure_for_the_same_month', async () => {
  const snapshot = await loadMortgageRatesSnapshot({ now: NOW });
  const corrected = snapshot.bankDisclosures.rows.find(
    row => row.bankName === '예시은행 가' && row.rateType === 'variable'
  );

  assert.deepEqual(
    { minRate: corrected?.minRate, maxRate: corrected?.maxRate },
    { minRate: 3.94, maxRate: 5.45 }
  );
});

test('rate_summary_returns_both_latest_values_with_as_of_and_worst_freshness', async () => {
  const snapshot = await loadMortgageRatesSnapshot({
    scenario: 'delayed',
    now: NOW,
  });
  const summary = await loadMortgageRateSummary({
    scenario: 'delayed',
    now: NOW,
  });

  assert.deepEqual(
    {
      isSampleData: summary.isSampleData,
      maturities: summary.items.map(item => item.maturity),
      values: summary.items.map(item => item.value),
      asOf: summary.asOf,
      freshness: summary.freshness,
    },
    {
      isSampleData: true,
      maturities: ['6m', '5y'],
      values: [
        snapshot.market.short.latestValue,
        snapshot.market.long.latestValue,
      ],
      asOf: '2026-12-03',
      freshness: 'delayed',
    }
  );
});

test('fixture_scenario_follows_request_only_when_override_is_allowed', () => {
  assert.deepEqual(
    {
      allowed: resolveFixtureScenario('delayed', true),
      allowedArray: resolveFixtureScenario(['missing-gap', 'normal'], true),
      unknown: resolveFixtureScenario('ranking', true),
      absent: resolveFixtureScenario(undefined, true),
      production: resolveFixtureScenario('delayed', false),
    },
    {
      allowed: 'delayed',
      allowedArray: 'missing-gap',
      unknown: 'normal',
      absent: 'normal',
      production: 'normal',
    }
  );
});
