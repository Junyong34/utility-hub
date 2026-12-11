import assert from 'node:assert/strict';
import test from 'node:test';

import { formatCurrencyToKoreanUnits } from '../../../../shared/domain/money-formatting.ts';
import { PYEONG_CALCULATOR_MANIFEST } from './manifest.ts';
import {
  MAX_WON_INPUT,
  calculateTotalPrice,
  calculateUnitPrice,
  parseWonInput,
  sanitizeWonText,
} from './unit-price.ts';

test('unit_price_is_rounded_to_won_when_total_price_and_area_are_given', () => {
  // 8억 × 3.3058 ÷ 112.4 = 23,528,825.6…, 8억 ÷ 112.4 = 7,117,437.7…
  assert.deepEqual(calculateUnitPrice(800_000_000, 112.4), {
    perPyeong: 23_528_826,
    perSquareMeter: 7_117_438,
  });
});

test('exclusive_basis_gives_higher_unit_price_than_supply_basis_for_same_total', () => {
  // 8억 × 3.3058 ÷ 84 = 31,483,809.5…, 8억 ÷ 84 = 9,523,809.5…
  assert.deepEqual(calculateUnitPrice(800_000_000, 84), {
    perPyeong: 31_483_810,
    perSquareMeter: 9_523_810,
  });
});

test('total_price_uses_unrounded_pyeong_when_unit_price_is_given', () => {
  // 표시용 34.0평이 아니라 112.4 ÷ 3.3058평을 곱한다.
  assert.equal(calculateTotalPrice(25_000_000, 112.4), 850_021_175);
});

test('total_price_differs_by_basis_when_unit_price_is_the_same', () => {
  assert.equal(calculateTotalPrice(25_000_000, 84), 635_247_141);
});

test('round_trip_error_stays_within_half_won_per_pyeong', () => {
  for (const area of [18.5, 59, 84, 112.4, 244.7]) {
    for (const total of [99_999_999, 800_000_000, 12_345_678_901]) {
      const { perPyeong } = calculateUnitPrice(total, area);
      const error = Math.abs(calculateTotalPrice(perPyeong, area) - total);
      assert.ok(
        error <= (area / 3.3058) * 0.5 + 0.5,
        `${total}원, ${area}㎡: ${error}원`
      );
    }
  }
});

test('no_price_is_calculated_when_amount_or_area_is_missing_or_zero', () => {
  for (const [amount, area] of [
    [null, 84],
    [0, 84],
    [800_000_000, null],
    [800_000_000, 0],
  ]) {
    assert.equal(calculateUnitPrice(amount, area), null);
    assert.equal(calculateTotalPrice(amount, area), null);
  }
});

test('won_input_is_rejected_when_empty_zero_or_over_the_limit', () => {
  assert.equal(parseWonInput(''), null);
  assert.equal(parseWonInput('0'), null);
  assert.equal(parseWonInput(String(MAX_WON_INPUT + 1)), null);
  assert.equal(parseWonInput(String(MAX_WON_INPUT)), MAX_WON_INPUT);
});

test('won_text_keeps_only_whole_won_digits', () => {
  assert.equal(sanitizeWonText('800,000,000원'), '800000000');
  assert.equal(sanitizeWonText('0500'), '500');
  assert.equal(sanitizeWonText('1,000.5'), '1000');
  assert.equal(sanitizeWonText('abc'), '');
});

test('faq_prices_match_the_calculator_for_the_stated_conditions', () => {
  const answers = PYEONG_CALCULATOR_MANIFEST.faq
    .map(item => item.answer)
    .join('\n');

  for (const won of [
    calculateUnitPrice(800_000_000, 112.4).perPyeong,
    calculateUnitPrice(800_000_000, 84).perPyeong,
    calculateTotalPrice(25_000_000, 112.4),
    calculateTotalPrice(25_000_000, 84),
  ]) {
    assert.ok(
      answers.includes(formatCurrencyToKoreanUnits(won)),
      formatCurrencyToKoreanUnits(won)
    );
  }
});
