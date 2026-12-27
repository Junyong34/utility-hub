import assert from 'node:assert/strict';
import test from 'node:test';

import { calculateRentTaxCredit } from './calculation.ts';

const standard = {
  year: 2026,
  grossSalary: 40_000_000,
  income: { kind: 'wages-only' },
  monthlyRent: 600_000,
  paidMonths: 12,
  remainingIncomeTax: null,
  household: { kind: 'standard' },
  area: 85,
  assessedValue: null,
  expandedAreaLimit: null,
  addressMatches: true,
  eligibleLeaseName: true,
};

test('2026년 총급여 4천만원과 월세 60만원 12개월의 예상 공제액은 122만4천원이다', () => {
  const result = calculateRentTaxCredit(standard);
  assert.equal(result.kind, 'calculated');
  assert.equal(result.credit, 1_224_000);
});

test('낸 월세가 1천만원보다 많으면 초과분을 빼고 170만원을 공제한다', () => {
  const result = calculateRentTaxCredit({
    ...standard,
    monthlyRent: 1_200_000,
  });
  assert.equal(result.kind, 'calculated');
  assert.equal(result.credit, 1_700_000);
  assert.equal(result.excludedRent, 4_400_000);
});

test('총급여 5,500만원과 8,000만원의 1원 경계에서 공제율과 자격이 달라진다', () => {
  for (const [grossSalary, expectedPercent] of [
    [55_000_000, 17],
    [55_000_001, 15],
    [80_000_000, 15],
    [80_000_001, null],
  ]) {
    const result = calculateRentTaxCredit({ ...standard, grossSalary });
    if (expectedPercent === null) {
      assert.equal(result.kind, 'unmet');
    } else {
      assert.equal(result.kind, 'calculated');
      assert.equal(result.ratePercent, expectedPercent);
    }
  }
});

test('세금 감소 추정액은 월세 공제 전에 남은 소득세액까지만 반영한다', () => {
  for (const remainingIncomeTax of [0, 300_000]) {
    const result = calculateRentTaxCredit({ ...standard, remainingIncomeTax });
    assert.equal(result.kind, 'calculated');
    assert.equal(result.taxReduction, remainingIncomeTax);
  }
});

test('합산 종합소득금액도 17% 구간과 공제 자격에 적용한다', () => {
  for (const [amount, expectedKind, expectedPercent] of [
    [45_000_000, 'calculated', 17],
    [45_000_001, 'calculated', 15],
    [70_000_000, 'calculated', 15],
    [70_000_001, 'unmet', undefined],
  ]) {
    const result = calculateRentTaxCredit({
      ...standard,
      income: { kind: 'combined', amount },
    });
    assert.equal(result.kind, expectedKind);
    assert.equal(result.ratePercent, expectedPercent);
  }
});

test('별거 배우자의 월세 한도에서는 세대주가 적용한 월세액을 먼저 뺀다', () => {
  const result = calculateRentTaxCredit({
    ...standard,
    household: { kind: 'spouse', headRent: 9_000_000 },
  });
  assert.equal(result.kind, 'calculated');
  assert.equal(result.rentLimit, 1_000_000);
  assert.equal(result.credit, 170_000);
});

test('전용면적과 기준시가 중 하나가 주택 요건을 충족하면 계산한다', () => {
  const byPrice = calculateRentTaxCredit({
    ...standard,
    area: 110,
    assessedValue: 400_000_000,
  });
  const byArea = calculateRentTaxCredit({
    ...standard,
    area: 100,
    expandedAreaLimit: true,
  });
  assert.equal(byPrice.kind, 'calculated');
  assert.equal(byArea.kind, 'calculated');
});

test('확인하지 않은 전입이나 소득 조건은 충족으로 판정하지 않는다', () => {
  assert.equal(
    calculateRentTaxCredit({ ...standard, addressMatches: null }).kind,
    'needs-review'
  );
  assert.equal(
    calculateRentTaxCredit({ ...standard, income: null }).kind,
    'needs-review'
  );
});

test('같은 월세라도 낸 해에 따라 2026년은 1천만원, 2027년은 1,400만원까지 공제한다', () => {
  for (const [year, credit, excludedRent] of [
    [2026, 1_700_000, 4_400_000],
    [2027, 2_380_000, 400_000],
  ]) {
    const result = calculateRentTaxCredit({
      ...standard,
      year,
      monthlyRent: 1_200_000,
    });
    assert.equal(result.kind, 'calculated');
    assert.equal(result.credit, credit);
    assert.equal(result.excludedRent, excludedRent);
  }
});

test('2027년 별거 배우자의 한도는 1,400만원에서 세대주가 적용한 월세액을 뺀다', () => {
  const result = calculateRentTaxCredit({
    ...standard,
    year: 2027,
    household: { kind: 'spouse', headRent: 9_000_000 },
  });
  assert.equal(result.kind, 'calculated');
  assert.equal(result.rentLimit, 5_000_000);
});

test('2027년 15% 구간이면 15%로 계산하고 청년일 때의 공제액을 따로 알린다', () => {
  const youthCredit = changes =>
    calculateRentTaxCredit({
      ...standard,
      monthlyRent: 1_200_000,
      grossSalary: 60_000_000,
      year: 2027,
      ...changes,
    }).youthCredit;
  const result = calculateRentTaxCredit({
    ...standard,
    monthlyRent: 1_200_000,
    grossSalary: 60_000_000,
    year: 2027,
  });
  assert.equal(result.kind, 'calculated');
  assert.equal(result.credit, 2_100_000);
  assert.equal(youthCredit({}), 2_380_000);
  assert.equal(youthCredit({ grossSalary: 55_000_000 }), null);
  assert.equal(youthCredit({ year: 2026 }), null);
});

test('기준을 확인하지 않은 연도의 월세는 계산하지 않는다', () => {
  for (const year of [2025, 2028, NaN]) {
    assert.equal(
      calculateRentTaxCredit({ ...standard, year }).kind,
      'unsupported'
    );
  }
});
