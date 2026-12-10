import assert from 'node:assert/strict';
import test from 'node:test';

import {
  compareSupplyArea,
  convertArea,
  convertAreaInput,
  formatAreaInputEcho,
  formatAreaResult,
  parseAreaInput,
  pyeongToSquareMeters,
  squareMetersToPyeong,
} from './area.ts';

test('exclusive_84sqm_converts_to_about_25_4_pyeong', () => {
  assert.equal(squareMetersToPyeong(84), 25.4);
});

test('exclusive_59sqm_converts_to_about_17_8_pyeong', () => {
  assert.equal(squareMetersToPyeong(59), 17.8);
});

test('one_pyeong_converts_back_to_3_3_sqm_after_rounding', () => {
  assert.equal(pyeongToSquareMeters(1), 3.3);
});

test('pyeong_to_sqm_rounds_to_one_decimal_when_result_has_more_digits', () => {
  // 25 × 3.3058 = 82.645
  assert.equal(pyeongToSquareMeters(25), 82.6);
  // 34 × 3.3058 = 112.3972
  assert.equal(pyeongToSquareMeters(34), 112.4);
});

test('sqm_to_pyeong_rounds_half_up_at_the_second_decimal', () => {
  // 3.3058 × 10.05 = 33.22329 → 10.05평 → 10.1평
  assert.equal(squareMetersToPyeong(3.3058 * 10.05), 10.1);
});

test('convert_area_returns_both_units_when_input_is_sqm', () => {
  assert.deepEqual(convertArea(84, 'sqm'), {
    unit: 'sqm',
    input: 84,
    squareMeters: 84,
    pyeong: 25.4,
  });
});

test('convert_area_returns_both_units_when_input_is_pyeong', () => {
  assert.deepEqual(convertArea(25, 'pyeong'), {
    unit: 'pyeong',
    input: 25,
    squareMeters: 82.6,
    pyeong: 25,
  });
});

test('area_input_accepts_commas_spaces_and_unit_suffixes', () => {
  assert.equal(parseAreaInput(' 1,234.5 '), 1234.5);
  assert.equal(parseAreaInput('84㎡'), 84);
  assert.equal(parseAreaInput('25평'), 25);
  assert.equal(parseAreaInput('84.'), 84);
});

test('area_input_is_rejected_when_empty_non_numeric_zero_or_too_large', () => {
  assert.deepEqual(
    ['', '   ', 'abc', '8a4', '-84', '0', '0.0', '100001', '1.2.3', null].map(
      parseAreaInput
    ),
    [null, null, null, null, null, null, null, null, null, null]
  );
});

test('convert_area_input_returns_null_when_input_is_invalid', () => {
  assert.equal(convertAreaInput('', 'sqm'), null);
  assert.deepEqual(convertAreaInput('59', 'sqm'), {
    unit: 'sqm',
    input: 59,
    squareMeters: 59,
    pyeong: 17.8,
  });
});

test('supply_comparison_shows_exclusive_and_supply_pyeong_side_by_side', () => {
  assert.deepEqual(
    compareSupplyArea({ exclusiveSquareMeters: 84, supplySquareMeters: 112 }),
    {
      ok: true,
      comparison: {
        exclusiveSquareMeters: 84,
        exclusivePyeong: 25.4,
        supplySquareMeters: 112,
        supplyPyeong: 33.9,
        commonSquareMeters: 28,
        exclusiveRatioPercent: 75,
      },
    }
  );
});

test('supply_comparison_is_rejected_when_supply_is_smaller_than_exclusive', () => {
  assert.deepEqual(
    compareSupplyArea({ exclusiveSquareMeters: 84, supplySquareMeters: 80 }),
    { ok: false, reason: 'supply-smaller-than-exclusive' }
  );
});

test('supply_comparison_allows_equal_supply_and_exclusive_area', () => {
  const result = compareSupplyArea({
    exclusiveSquareMeters: 59,
    supplySquareMeters: 59,
  });
  assert.equal(result.ok, true);
  assert.equal(result.ok && result.comparison.exclusiveRatioPercent, 100);
});

test('round_trip_sqm_to_pyeong_and_back_stays_within_rounding_error', () => {
  for (let sqm = 10; sqm <= 300; sqm += 0.7) {
    const back = pyeongToSquareMeters(squareMetersToPyeong(sqm));
    // 평 반올림 오차(±0.05평 ≈ ±0.166㎡) + ㎡ 반올림 오차(±0.05㎡)
    assert.ok(Math.abs(back - sqm) <= 0.22, `${sqm}㎡ → ${back}㎡`);
  }
});

test('area_results_are_formatted_with_one_decimal_and_thousands_separator', () => {
  assert.equal(formatAreaResult(25.4), '25.4');
  assert.equal(formatAreaResult(84), '84.0');
  assert.equal(formatAreaResult(1234.5), '1,234.5');
});

test('area_input_echo_keeps_up_to_two_decimals_without_trailing_zeros', () => {
  assert.equal(formatAreaInputEcho(84), '84');
  assert.equal(formatAreaInputEcho(84.25), '84.25');
});
