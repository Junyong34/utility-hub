import assert from 'node:assert/strict';
import test from 'node:test';

import { calculateRentConversion } from './conversion.ts';
import { calculateLegalCapPercent } from './policies.ts';

const CAP = 5.25;

function toRent(overrides = {}) {
  return calculateRentConversion(
    {
      mode: 'to-rent',
      jeonse: 300_000_000,
      keep: 100_000_000,
      ratePercent: CAP,
      ...overrides,
    },
    CAP
  );
}

function toJeonse(overrides = {}) {
  return calculateRentConversion(
    {
      mode: 'to-jeonse',
      deposit: 100_000_000,
      rent: 500_000,
      ratePercent: CAP,
      ...overrides,
    },
    CAP
  );
}

function adjust(overrides = {}) {
  return calculateRentConversion(
    {
      mode: 'adjust',
      deposit: 100_000_000,
      rent: 500_000,
      change: 'up',
      amount: 50_000_000,
      ratePercent: CAP,
      ...overrides,
    },
    CAP
  );
}

test('legal_cap_adds_two_points_to_base_rate_when_sum_is_below_ten_percent', () => {
  assert.equal(calculateLegalCapPercent(3.25), 5.25);
  assert.equal(calculateLegalCapPercent(2.5), 4.5);
});

test('legal_cap_stays_at_ten_percent_when_base_rate_is_eight_or_higher', () => {
  assert.equal(calculateLegalCapPercent(8), 10);
  assert.equal(calculateLegalCapPercent(9.5), 10);
});

test('jeonse_becomes_deposit_plus_monthly_rent_when_part_of_deposit_is_converted', () => {
  assert.deepEqual(toRent(), {
    status: 'ok',
    mode: 'to-rent',
    ratePercent: 5.25,
    convertedAmount: 200_000_000,
    depositAfter: 100_000_000,
    rentBefore: 0,
    rentAfter: 875_000,
    rentFreeIncrease: null,
    cap: { status: 'within' },
  });
});

test('monthly_rent_drops_fraction_of_won_when_conversion_is_not_exact', () => {
  // 1억원 × 5.25% ÷ 12 = 437,500원, 1억 1원은 437,500.004…원
  assert.equal(toRent({ jeonse: 100_000_001, keep: 0 }).rentAfter, 437_500);
  // 1천만원 × 4.7% ÷ 12 = 39,166.66…원
  assert.equal(
    toRent({ jeonse: 10_000_000, keep: 0, ratePercent: 4.7 }).rentAfter,
    39_166
  );
});

test('monthly_rent_becomes_full_jeonse_when_rent_is_converted_to_deposit', () => {
  const result = toJeonse();

  assert.equal(result.status, 'ok');
  // 50만원 × 12 ÷ 5.25% = 114,285,714.28…원
  assert.equal(result.convertedAmount, 114_285_714);
  assert.equal(result.depositAfter, 214_285_714);
  assert.equal(result.rentAfter, 0);
});

test('round_trip_restores_jeonse_when_rent_is_converted_back_at_same_rate', () => {
  for (const ratePercent of [2.5, 4.7, 5.25, 10]) {
    for (const jeonse of [123_456_789, 300_000_000, 987_000_000]) {
      const rent = toRent({ jeonse, keep: 50_000_000, ratePercent });
      const back = toJeonse({
        deposit: rent.depositAfter,
        rent: rent.rentAfter,
        ratePercent,
      });
      // 월세에서 1원 미만을 버린 만큼만 차이 난다.
      const tolerance = Math.ceil(1200 / ratePercent);
      assert.ok(
        Math.abs(back.depositAfter - jeonse) <= tolerance,
        `${jeonse}원, ${ratePercent}%: ${back.depositAfter}원`
      );
    }
  }
});

test('rent_goes_down_when_deposit_is_raised', () => {
  const result = adjust();

  assert.equal(result.depositAfter, 150_000_000);
  assert.equal(result.rentAfter, 281_250);
  assert.equal(result.rentFreeIncrease, null);
});

test('rent_goes_up_when_deposit_is_lowered', () => {
  const result = adjust({ change: 'down' });

  assert.equal(result.depositAfter, 50_000_000);
  assert.equal(result.rentAfter, 718_750);
});

test('rent_stops_at_zero_and_reports_enough_increase_when_deposit_is_raised_too_much', () => {
  const result = adjust({ amount: 200_000_000 });

  assert.equal(result.rentAfter, 0);
  assert.equal(result.rentFreeIncrease, 114_285_715);
});

test('rent_is_zero_without_excess_notice_when_increase_exactly_covers_rent', () => {
  // 875,000원 × 12 ÷ 5.25% = 2억원
  const result = adjust({ rent: 875_000, amount: 200_000_000 });

  assert.equal(result.rentAfter, 0);
  assert.equal(result.rentFreeIncrease, null);
});

test('cap_is_exceeded_only_when_rate_is_above_the_cap', () => {
  assert.deepEqual(toRent({ ratePercent: 5.25 }).cap, { status: 'within' });
  assert.deepEqual(toRent({ ratePercent: 5.26 }).cap, {
    status: 'over',
    rentAtCap: 875_000,
  });
  assert.deepEqual(adjust({ change: 'down', ratePercent: 6 }).cap, {
    status: 'over',
    rentAtCap: 718_750,
  });
});

test('cap_is_not_judged_when_rent_is_converted_to_deposit', () => {
  assert.deepEqual(toJeonse({ ratePercent: 8 }).cap, {
    status: 'not-applicable',
  });
  assert.deepEqual(adjust({ change: 'up', ratePercent: 8 }).cap, {
    status: 'not-applicable',
  });
});

test('calculation_asks_for_rate_when_rate_is_empty_zero_negative_or_above_hundred', () => {
  for (const ratePercent of [null, 0, -1, 100.01]) {
    const result = toRent({ ratePercent });
    assert.equal(result.status, 'invalid');
    assert.equal(result.field, 'rate');
  }
});

test('calculation_points_to_missing_amount_when_required_input_is_empty', () => {
  assert.equal(toRent({ jeonse: null }).field, 'jeonse');
  assert.equal(toJeonse({ rent: null }).field, 'rent');
  assert.equal(adjust({ rent: 0 }).field, 'rent');
  assert.equal(adjust({ amount: null }).field, 'amount');
});

test('empty_optional_deposit_counts_as_zero', () => {
  assert.equal(toRent({ keep: null }).rentAfter, 1_312_500);
  assert.equal(toJeonse({ deposit: null }).depositAfter, 114_285_714);
});

test('calculation_is_rejected_when_deposit_would_not_shrink_or_go_below_zero', () => {
  assert.equal(toRent({ keep: 300_000_000 }).field, 'keep');
  assert.equal(adjust({ change: 'down', amount: 100_000_001 }).field, 'amount');
  assert.equal(adjust({ change: 'down', amount: 100_000_000 }).status, 'ok');
});
