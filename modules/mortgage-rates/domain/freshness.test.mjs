import assert from 'node:assert/strict';
import test from 'node:test';

import {
  resolveDisclosureFreshness,
  resolveMarketFreshness,
  toKstIsoDate,
  worstFreshness,
} from './freshness.ts';

// 2026-12-10 is a Thursday.

test('market_is_fresh_when_latest_value_is_previous_business_day', () => {
  assert.equal(resolveMarketFreshness('2026-12-09', '2026-12-10'), 'fresh');
});

test('market_is_fresh_on_monday_when_latest_value_is_friday', () => {
  assert.equal(resolveMarketFreshness('2026-12-04', '2026-12-07'), 'fresh');
});

test('market_tolerates_two_unpublished_business_days_without_holiday_calendar', () => {
  // asOf Mon 12-07, today Thu 12-10: Tue and Wed unpublished
  assert.equal(resolveMarketFreshness('2026-12-07', '2026-12-10'), 'fresh');
});

test('market_is_delayed_when_three_business_days_are_unpublished', () => {
  // asOf Fri 12-04, today Thu 12-10: Mon, Tue, Wed unpublished
  assert.equal(resolveMarketFreshness('2026-12-04', '2026-12-10'), 'delayed');
});

test('market_is_fresh_across_a_long_holiday_when_holidays_are_given', () => {
  const nonBusinessDates = new Set(['2026-12-07', '2026-12-08', '2026-12-09']);
  assert.equal(
    resolveMarketFreshness('2026-12-04', '2026-12-10', { nonBusinessDates }),
    'fresh'
  );
});

test('market_is_missing_when_more_than_ten_business_days_are_unpublished', () => {
  assert.equal(resolveMarketFreshness('2026-11-20', '2026-12-10'), 'missing');
});

test('market_is_missing_when_no_value_was_ever_observed', () => {
  assert.equal(resolveMarketFreshness(null, '2026-12-10'), 'missing');
});

test('disclosure_freshness_follows_month_distance', () => {
  assert.deepEqual(
    ['2026-12', '2026-11', '2026-10', '2026-09', '2026-08', null].map(month =>
      resolveDisclosureFreshness(month, '2026-12-10')
    ),
    ['fresh', 'fresh', 'delayed', 'delayed', 'missing', 'missing']
  );
});

test('kst_date_rolls_over_at_korean_midnight_not_utc', () => {
  assert.deepEqual(
    [
      toKstIsoDate(new Date('2026-12-09T14:59:00Z')),
      toKstIsoDate(new Date('2026-12-09T15:00:00Z')),
    ],
    ['2026-12-09', '2026-12-10']
  );
});

test('worst_freshness_prefers_missing_over_delayed_over_fresh', () => {
  assert.deepEqual(
    [
      worstFreshness(['fresh', 'fresh']),
      worstFreshness(['fresh', 'delayed']),
      worstFreshness(['delayed', 'missing', 'fresh']),
    ],
    ['fresh', 'delayed', 'missing']
  );
});
