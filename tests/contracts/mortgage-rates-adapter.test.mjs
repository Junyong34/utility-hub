import assert from 'node:assert/strict';
import test from 'node:test';

import {
  FIXTURE_SCENARIOS,
  buildCollectedSnapshot,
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
  'repaymentType',
  'source',
];

const INDICATOR_NAMES = [
  'CD(91일)',
  '산금채(1년)',
  '국고채(3년)',
  '국고채(5년)',
];

function freshnessOf(snapshot) {
  return {
    market: [...new Set(snapshot.market.map(({ freshness }) => freshness))],
    disclosures: snapshot.bankDisclosures.freshness,
  };
}

test('mortgage_rates_snapshot_is_marked_as_sample_data_in_every_scenario', async () => {
  for (const scenario of FIXTURE_SCENARIOS) {
    const snapshot = await loadMortgageRatesSnapshot({ scenario, now: NOW });

    assert.deepEqual(
      {
        isSampleData: snapshot.isSampleData,
        marketSourceIsSample: snapshot.market[0].source.isSample,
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

test('market_indicators_are_listed_by_official_name_with_unit_and_source', async () => {
  const snapshot = await loadMortgageRatesSnapshot({
    scenario: 'normal',
    now: NOW,
  });

  assert.deepEqual(
    snapshot.market.map(({ indicator, unit, source }) => ({
      name: indicator.name,
      unit,
      hasSourceName: source.name.length > 0,
    })),
    INDICATOR_NAMES.map(name => ({
      name,
      unit: 'percent-per-annum',
      hasSourceName: true,
    }))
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
      asOf: snapshot.market[0].asOf,
      freshness: freshnessOf(snapshot),
      missingRanges: snapshot.market[3].missingRanges,
    },
    {
      today: '2026-12-10',
      asOf: '2026-12-09',
      freshness: { market: ['fresh'], disclosures: 'fresh' },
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
      asOf: snapshot.market[3].asOf,
      hasLatestValue: snapshot.market[3].latestValue !== null,
    },
    {
      freshness: { market: ['delayed'], disclosures: 'delayed' },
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
  const nullCount = snapshot.market[0].observations.filter(
    observation => observation.value === null
  ).length;

  assert.deepEqual(
    {
      freshness: freshnessOf(snapshot),
      missingRangeCount: snapshot.market[0].missingRanges.length,
      nullCount,
    },
    {
      freshness: { market: ['missing'], disclosures: 'missing' },
      missingRangeCount: 2,
      nullCount: 6 + 12,
    }
  );
});

test('market_observations_have_one_entry_per_date_in_ascending_order', async () => {
  const snapshot = await loadMortgageRatesSnapshot({
    scenario: 'normal',
    now: NOW,
  });
  const dates = snapshot.market[0].observations.map(({ date }) => date);

  assert.deepEqual(dates, [...new Set(dates)].sort());
});

test('unlisted_banks_are_listed_in_name_order_with_disclosure_fields_only', async () => {
  const snapshot = await loadMortgageRatesSnapshot({
    scenario: 'normal',
    now: NOW,
  });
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
  const snapshot = await loadMortgageRatesSnapshot({
    scenario: 'normal',
    now: NOW,
  });
  const corrected = snapshot.bankDisclosures.rows.find(
    row => row.bankName === '예시은행 가' && row.rateType === 'variable'
  );

  assert.deepEqual(
    { minRate: corrected?.minRate, maxRate: corrected?.maxRate },
    { minRate: 3.94, maxRate: 5.45 }
  );
});

test('rate_summary_returns_every_latest_value_with_as_of_and_worst_freshness', async () => {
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
      labels: summary.market.items.map(item => item.label),
      values: summary.market.items.map(item => item.value),
      asOf: summary.market.asOf,
      freshness: summary.market.freshness,
    },
    {
      isSampleData: true,
      labels: INDICATOR_NAMES,
      values: snapshot.market.map(({ latestValue }) => latestValue),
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
      unknown: null,
      absent: null,
      production: null,
    }
  );
});

const collectedRow = {
  bankCode: '1',
  bankName: '나은행',
  repaymentType: 'installment',
  rateType: 'variable',
  minRate: 4.3,
  maxRate: 5.5,
  disclosureMonth: '2026-11',
};

test('collected_rates_show_official_sources_and_grouping_basis_without_sample_flag', async () => {
  const snapshot = await loadMortgageRatesSnapshot({ now: NOW });
  const describe = table => ({
    hasRows: table.rows.length > 0,
    source: table.source.name,
    isSample: table.source.isSample,
    basis: table.basis,
  });

  assert.equal(snapshot.isSampleData, false);
  assert.deepEqual(
    [describe(snapshot.bankDisclosures), describe(snapshot.jeonseDisclosures)],
    [
      {
        hasRows: true,
        source: '금융감독원 금융상품통합비교공시',
        isSample: false,
        basis: '아파트 담보 상품 기준',
      },
      {
        hasRows: true,
        source: '금융감독원 금융상품통합비교공시',
        isSample: false,
        basis: '전세자금대출 전체 상품 기준',
      },
    ]
  );
});

test('rate_summary_ranges_use_only_the_repayment_type_they_are_labeled_with', async () => {
  const { disclosures } = await loadMortgageRateSummary({ now: NOW });
  const { bankDisclosures, jeonseDisclosures } =
    await loadMortgageRatesSnapshot({ now: NOW });
  const lowest = ({ rows }, repaymentType) =>
    Math.min(
      ...rows
        .filter(row => row.repaymentType === repaymentType)
        .map(row => row.minRate)
    );

  assert.deepEqual(
    disclosures.items.map(({ repaymentType, range }) => [
      repaymentType,
      range.minRate,
    ]),
    [
      ['installment', lowest(bankDisclosures, 'installment')],
      ['bullet', lowest(jeonseDisclosures, 'bullet')],
    ]
  );
});

test('collected_snapshot_has_no_market_rates_when_nothing_is_collected', () => {
  const snapshot = buildCollectedSnapshot(
    {
      disclosures: { mortgage: [collectedRow], jeonse: [] },
      market: {},
    },
    '2026-12-10'
  );

  assert.equal(snapshot.market, null);
});

test('collected_market_rates_keep_official_names_and_recent_three_months', () => {
  const snapshot = buildCollectedSnapshot(
    {
      disclosures: { mortgage: [collectedRow], jeonse: [] },
      market: {
        '국고채(3년)': [{ date: '2026-12-09', value: 3.7 }],
        'CD(91일)': [
          { date: '2026-08-03', value: 2.6 },
          { date: '2026-12-08', value: 2.7 },
          { date: '2026-12-09', value: 2.72 },
        ],
      },
    },
    '2026-12-10'
  );

  assert.deepEqual(
    snapshot.market.map(series => ({
      name: series.indicator.name,
      dates: series.observations.map(({ date }) => date),
      changeBp: series.changeBp,
      freshness: series.freshness,
    })),
    [
      {
        name: 'CD(91일)',
        dates: ['2026-12-08', '2026-12-09'],
        changeBp: 2,
        freshness: 'fresh',
      },
      {
        name: '국고채(3년)',
        dates: ['2026-12-09'],
        changeBp: null,
        freshness: 'fresh',
      },
    ]
  );
});
