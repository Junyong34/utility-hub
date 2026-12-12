import assert from 'node:assert/strict';
import test from 'node:test';

import { calculateRentalYield } from './calculation.ts';

const example = {
  purchasePrice: 300_000_000,
  acquisitionCosts: 10_000_000,
  deposit: 30_000_000,
  monthlyRent: 1_500_000,
  monthlyOperatingCost: 200_000,
  vacancyPercent: 0,
  loanAmount: 100_000_000,
  loanRatePercent: 3.5,
};

test('공실이 없으면 연 월세에서 운영비와 이자를 순서대로 뺀다', () => {
  const result = calculateRentalYield(example);
  assert.equal(result.kind, 'calculated');
  assert.equal(result.annualRent, 18_000_000);
  assert.equal(result.annualNetIncome, 15_600_000);
  assert.equal(result.annualInterest, 3_500_000);
  assert.equal(result.annualCashFlow, 12_100_000);
  assert.equal(result.grossYieldPercent, 6);
  assert.equal(result.netYieldPercent.toFixed(2), '5.03');
  assert.equal(result.equityYield.percent.toFixed(2), '6.72');
});

test('공실률 100%에도 연 운영비는 나가고 총수익률은 계약 월세 기준을 유지한다', () => {
  const result = calculateRentalYield({ ...example, vacancyPercent: 100 });
  assert.equal(result.grossYieldPercent, 6);
  assert.equal(result.annualEffectiveRent, 0);
  assert.equal(result.annualNetIncome, -2_400_000);
  assert.equal(result.annualCashFlow, -5_900_000);
});

test('대출이 없으면 자기자본과 현금흐름에 이자를 반영하지 않는다', () => {
  const result = calculateRentalYield({ ...example, loanAmount: 0 });
  assert.deepEqual(
    [result.equity, result.annualInterest, result.annualCashFlow],
    [280_000_000, 0, 15_600_000]
  );
});

test('자기자본이 0원 이하이면 이유를 보여주고 다른 수익률은 계산한다', () => {
  for (const loanAmount of [280_000_000, 281_000_000]) {
    const result = calculateRentalYield({ ...example, loanAmount });
    assert.deepEqual(result.equityYield, {
      kind: 'unavailable',
      reason: '자기자본이 0원 이하라 수익률을 계산할 수 없어요.',
    });
    assert.equal(result.grossYieldPercent, 6);
  }
});
