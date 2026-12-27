import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildRepaymentSeries,
  calculateLoan,
  getRepaymentUnit,
} from '../public.ts';

const METHODS = ['equal-payment', 'equal-principal', 'lump-sum'];

function seriesOf(principal, rate, months, method, unit) {
  const result = calculateLoan(principal, rate, months, method, true);
  return {
    result,
    series: buildRepaymentSeries(
      principal,
      result,
      unit ?? getRepaymentUnit(months)
    ),
  };
}

test('4억 원 연 4.5% 30년의 원금이 이자보다 많아지는 해와 첫 달·마지막 달 금액을 구한다', () => {
  const summary = METHODS.map(method => {
    const { series } = seriesOf(400_000_000, 4.5, 360, method);
    return [
      series.principalLeadsFrom,
      series.firstPayment,
      series.lastPayment,
      series.periods.length,
    ];
  });
  assert.deepEqual(summary, [
    [16, 2_026_741, 2_026_741, 30],
    [9, 2_611_111, 1_115_278, 30],
    [30, 1_500_000, 401_500_000, 30],
  ]);
});

test('어떤 조건이든 묶은 금액의 합은 대출금·총이자와 같고 남은 대출금은 늘지 않는다', () => {
  // 고정 시드로 만든 조건이라 실패해도 같은 입력으로 다시 확인할 수 있다.
  let seed = 20261227;
  const random = max => {
    seed = (seed * 48271) % 2147483647;
    return seed % max;
  };
  for (let run = 0; run < 300; run++) {
    const principal = 1 + random(2_000_000_000);
    const rate = random(2000) / 100;
    const months = 1 + random(600);
    const method = METHODS[random(3)];
    const label = [principal, rate, months, method].join(' / ');
    const { result, series } = seriesOf(principal, rate, months, method);

    const sum = key => series.periods.reduce((acc, p) => acc + p[key], 0);
    assert.equal(sum('principal'), principal, label);
    assert.equal(sum('interest'), result.totalInterest, label);
    assert.equal(sum('months'), months, label);

    let balance = principal;
    let paidInterest = 0;
    for (const period of series.periods) {
      assert.ok(period.remainingBalance <= balance, label);
      assert.ok(period.cumulativeInterest >= paidInterest, label);
      balance = period.remainingBalance;
      paidInterest = period.cumulativeInterest;
    }
    assert.equal(balance, 0, label);
    assert.equal(paidInterest, result.totalInterest, label);
  }
});

test('2년 이하는 월, 더 길면 12개월씩 묶고 남은 달은 마지막 해에 담는다', () => {
  const shape = months => {
    const { series } = seriesOf(100_000_000, 4, months, 'equal-payment');
    return [series.unit, series.periods.length, series.periods.at(-1).months];
  };
  assert.deepEqual(shape(1), ['month', 1, 1]);
  assert.deepEqual(shape(24), ['month', 24, 1]);
  assert.deepEqual(shape(25), ['year', 3, 1]);
  assert.deepEqual(shape(359), ['year', 30, 11]);
  assert.deepEqual(shape(600), ['year', 50, 12]);
});

test('금리가 0%면 이자 없이 첫 기간부터 원금만 갚는다', () => {
  const { series } = seriesOf(120_000_000, 0, 360, 'equal-payment');
  assert.equal(series.principalLeadsFrom, 1);
  assert.ok(series.periods.every(({ interest }) => interest === 0));
  // 월 333,333원씩 반올림한 상환표를 그대로 묶는다.
  assert.equal(series.periods[0].principal, 333_333 * 12);
});
