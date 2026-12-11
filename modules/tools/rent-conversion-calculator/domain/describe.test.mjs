import assert from 'node:assert/strict';
import test from 'node:test';

import { calculateRentConversion } from './conversion.ts';
import { describeCalculation } from './describe.ts';

function describe(input) {
  return describeCalculation(
    calculateRentConversion({ ratePercent: 5.25, ...input }, 5.25)
  );
}

test('explanation_shows_the_formula_for_each_direction', () => {
  assert.equal(
    describe({ mode: 'to-rent', jeonse: 300_000_000, keep: 100_000_000 }),
    '2억원 × 5.25% ÷ 12개월 = 월 87만 5,000원'
  );
  assert.equal(
    describe({ mode: 'to-jeonse', deposit: 0, rent: 875_000 }),
    '월세 87만 5,000원 × 12개월 ÷ 5.25% = 보증금 2억원'
  );
});

test('explanation_says_rent_is_zero_when_increase_is_larger_than_needed', () => {
  assert.equal(
    describe({
      mode: 'adjust',
      deposit: 0,
      rent: 500_000,
      change: 'up',
      amount: 200_000_000,
    }),
    '2억원 × 5.25% ÷ 12개월이 지금 월세 50만원보다 커서 월세는 0원'
  );
});
