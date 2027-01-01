import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateInheritanceTax } from './calculation.ts';

const base = {
  date: '2026-12-13',
  scope: 'ordinary',
  children: 1,
  spouse: 'joint',
  spouseAmount: 400_000_000,
  estate: 1_505_000_000,
  debt: 0,
  funeral: 0,
  burial: 0,
  netFinancial: 0,
  home: 'none',
  homeAmount: 0,
  gift: 'none',
  giftAmount: 0,
  giftDeducted: 0,
  giftTax: 0,
};
function estimate(extra = {}) {
  const report = calculateInheritanceTax({ ...base, ...extra });
  assert.equal(report.kind, 'estimated');
  return report;
}

test('과세가액이 일괄공제와 배우자공제 합계와 같으면 납부액이 없다', () => {
  const report = estimate({ estate: 1_005_000_000 });
  assert.deepEqual(
    [report.deductions, report.taxable, report.due],
    [1_000_000_000, 0, 0]
  );
});
test('배우자 실제 상속액 5억 미만과 법정지분을 비교하며 장례비를 지분에서 빼지 않는다', () => {
  const report = estimate();
  assert.deepEqual(
    [report.spouseDeduction, report.shareLimit, report.due, report.deadline],
    [500_000_000, 903_000_000, 87_300_000, '2027-06-30']
  );
  assert.deepEqual(report.comparison, [
    { amount: 0, due: 87_300_000 },
    { amount: 903_000_000, due: 9_409_000 },
  ]);
});
test('배우자 공제는 법정지분과 실제 상속액이 모두 30억을 넘어도 30억까지다', () => {
  assert.equal(
    estimate({ estate: 8_000_000_000, spouseAmount: 4_000_000_000 })
      .spouseDeduction,
    3_000_000_000
  );
});
test('자녀 둘이면 배우자의 법정지분은 순재산과 합산증여액의 3/7이다', () => {
  const result = estimate({
    children: 2,
    estate: 1_400_000_000,
    debt: 50_000_000,
    gift: 'exempt',
    giftAmount: 50_000_000,
    spouseAmount: 700_000_000,
  });
  assert.equal(result.spouseDeduction, 600_000_000);
});
test('장례비와 봉안시설 비용의 한도는 따로 적용하고 동거주택은 최대 6억을 공제한다', () => {
  const result = estimate({
    funeral: 15_000_000,
    burial: 8_000_000,
    home: 'eligible',
    homeAmount: 700_000_000,
  });
  assert.deepEqual(
    [result.funeralDeduction, result.homeDeduction, result.deductions],
    [15_000_000, 600_000_000, 1_490_000_000]
  );
});
test('순금융재산 전액, 최소 공제, 비례 공제, 최대 공제 구간을 구분한다', () => {
  assert.deepEqual(
    [10, 20, 50, 100, 200, 1000, 1200].map(
      n => estimate({ netFinancial: n * 1e6 }).financialDeduction
    ),
    [10, 20, 20, 20, 40, 200, 200].map(n => n * 1e6)
  );
});
const child = { spouse: 'none', spouseAmount: 0 };
test('단독 자녀의 사전증여 중 공제 후 잔액은 종합한도에서 빼고 증여세액을 공제한다', () => {
  const result = estimate({
    ...child,
    estate: 405_000_000,
    gift: 'single',
    giftAmount: 150_000_000,
    giftDeducted: 50_000_000,
    giftTax: 10_000_000,
  });
  assert.deepEqual(
    [result.limit, result.taxable, result.giftCredit, result.due],
    [450_000_000, 100_000_000, 10_000_000, 0]
  );
});
test('과세가액 5억원 이하면 종합한도에서 증여분을 빼지 않는다', () => {
  const result = estimate({
    ...child,
    estate: 355_000_000,
    gift: 'single',
    giftAmount: 150_000_000,
    giftDeducted: 50_000_000,
    giftTax: 10_000_000,
  });
  assert.deepEqual(
    [result.limit, result.taxable, result.giftCredit],
    [500_000_000, 0, 0]
  );
});
test('과세표준이 50만원부터 과세되며 자녀가 7명이면 기초·자녀공제를 선택한다', () => {
  assert.deepEqual(
    [499999, 500000].map(
      n => estimate({ ...child, children: 7, estate: 555_000_000 + n }).due
    ),
    [0, 48500]
  );
});
test('지원하지 않는 조건과 모순된 입력은 세액과 비교 결과를 남기지 않는다', () => {
  for (const extra of [
    { date: '2025-12-31' },
    { date: '2028-01-01' },
    { date: '2026-02-29' },
    { scope: 'special' },
    { spouse: 'sole' },
    { spouseAmount: base.estate },
    { children: 0 },
    { debt: -1 },
    {
      gift: 'single',
      giftAmount: 150_000_000,
      giftDeducted: 50_000_000,
      giftTax: 10_000_000,
    },
    {
      ...child,
      gift: 'single',
      giftAmount: 150_000_000,
      giftDeducted: 50_000_000,
      giftTax: 0,
    },
    { ...child, gift: 'exempt', giftAmount: 3_000_000_000 },
    { home: 'unknown' },
    { home: 'eligible', homeAmount: 1_200_000_000 },
  ]) {
    const result = calculateInheritanceTax({ ...base, ...extra });
    assert.deepEqual(Object.keys(result).sort(), ['kind', 'reason']);
  }
});
test('모든 표본에서 공제와 세액은 음수가 아니고 종합한도와 산출세액을 넘지 않는다', () => {
  for (let i = 1; i <= 400; i++) {
    const result = estimate({
      estate: i * 20_000_000,
      spouseAmount: i * 10_000_000,
      children: 1 + (i % 8),
      netFinancial: i * 5_000_000,
    });
    assert.ok(result.deductions >= 0 && result.deductions <= result.limit);
    assert.ok(result.due >= 0 && result.due <= result.tax);
  }
});
