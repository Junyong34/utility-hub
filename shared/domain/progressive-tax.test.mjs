import assert from 'node:assert/strict';
import test from 'node:test';

import { calculateProgressiveTax } from './progressive-tax.ts';

const exampleBrackets = [
  { from: 0, rate: 0.1 },
  { from: 100_000, rate: 0.2 },
  { from: 300_000, rate: 0.3 },
];

test('과세표준이 0원이면 세액도 0원이다', () => {
  assert.equal(calculateProgressiveTax(0, exampleBrackets), 0);
});

test('구간 경계를 넘긴 금액에만 높은 세율을 적용한다', () => {
  for (const [taxableAmount, expected] of [
    [99_990, 9_999],
    [100_000, 10_000],
    [100_010, 10_002],
    [300_000, 50_000],
    [300_010, 50_003],
  ]) {
    assert.equal(
      calculateProgressiveTax(taxableAmount, exampleBrackets),
      expected
    );
  }
});
