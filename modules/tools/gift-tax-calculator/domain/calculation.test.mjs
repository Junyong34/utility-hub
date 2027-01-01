import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateGiftTax } from './calculation.ts';

const gift = {
  date: '2026-03-12',
  relationship: 'parent',
  minor: false,
  amount: 300_000_000,
  debt: 0,
  special: false,
  history: [],
  previousTax: 0,
};
const prior = {
  date: '2024-02-01',
  source: 'same',
  amount: 100_000_000,
  basic: 50_000_000,
  special: 0,
};
const estimate = changes => calculateGiftTax({ ...gift, ...changes });

test('성인 자녀가 받은 첫 3억원은 신고 후 2억 6,120만원이 남는다', () => {
  assert.deepEqual(estimate({}), {
    kind: 'calculated',
    added: 0,
    basic: 50_000_000,
    special: 0,
    taxable: 250_000_000,
    tax: 40_000_000,
    surcharge: 0,
    priorCredit: 0,
    filingCredit: 1_200_000,
    due: 38_800_000,
    net: 261_200_000,
    deadline: '2026-06-30',
    debt: 0,
  });
});

test('아버지에게 받고 어머니에게 받을 때 부부의 증여는 합산하고 조부모와는 공제만 공유한다', () => {
  const result = estimate({
    history: [
      { ...prior, source: 'spouse', basic: 20_000_000 },
      { ...prior, source: 'other', basic: 30_000_000 },
    ],
    previousTax: 8_000_000,
  });
  assert.equal(result.added, 100_000_000);
  assert.equal(result.taxable, 380_000_000);
  assert.equal(result.priorCredit, 8_000_000);
  assert.equal(result.due, 56_260_000);
});

test('10년이 지난 증여는 합산과 공제에서 모두 빠진다', () => {
  assert.deepEqual(
    estimate({ history: [{ ...prior, date: '2016-03-11' }] }),
    estimate({})
  );
});

test('같은 사람에게 받은 금액이 1천만원 미만이면 공제만 줄어든다', () => {
  for (let amount = 1; amount <= 11_000_000; amount += 99_999) {
    const result = estimate({ history: [{ ...prior, amount, basic: amount }] });
    assert.equal(result.added, amount >= 10_000_000 ? amount : 0);
    assert.equal(result.taxable, 250_000_000 + amount);
  }
});

test('관계별 공제 한도를 적용하고 남은 과세표준이 50만원 미만이면 부과하지 않는다', () => {
  for (const [relationship, minor, limit] of [
    ['parent', true, 20_000_000],
    ['parent', false, 50_000_000],
    ['descendant', false, 50_000_000],
    ['spouse', false, 600_000_000],
    ['relative', false, 10_000_000],
    ['other', false, 0],
  ]) {
    for (const amount of [limit, limit + 499_999, limit + 500_000].filter(
      Boolean
    )) {
      assert.equal(
        estimate({ relationship, minor, amount }).tax,
        amount - limit < 500_000 ? 0 : 50_000
      );
    }
  }
});

test('이번에 남은 공제는 이번 증여액까지만 적용하고 과거 미성년 시절 공제는 유지한다', () => {
  const result = estimate({
    amount: 1_000_000,
    history: [{ ...prior, basic: 20_000_000 }],
    previousTax: 8_000_000,
  });
  assert.equal(result.priorCredit, 8_000_000);
  assert.equal(result.due, 0);
});

test('이전 산출세액이 안분 한도를 넘으면 한도까지만 공제한다', () => {
  const result = estimate({
    amount: 150_000_000,
    history: [prior],
    previousTax: 12_000_000,
  });
  assert.equal(result.priorCredit, 7_500_000);
});

test('혼인·출산 공제는 조부모에게 이미 쓴 금액만큼 줄고 인수한 빚도 순액에서 빠진다', () => {
  const result = estimate({
    debt: 50_000_000,
    special: true,
    history: [{ ...prior, source: 'other', basic: 0, special: 30_000_000 }],
  });
  assert.equal(result.special, 70_000_000);
  assert.equal(result.taxable, 130_000_000);
  assert.equal(result.net, 234_480_000);
});

test('손자녀 할증은 미성년자 20억원 초과에서만 40%이고 사망 예외에는 없다', () => {
  for (const [amount, minor, relationship, rate] of [
    [2e9, true, 'grandparent', 30],
    [2.1e9, true, 'grandparent', 40],
    [2.1e9, false, 'grandparent', 30],
    [2.1e9, true, 'exemptGrandparent', 0],
  ]) {
    const result = estimate({ amount, minor, relationship });
    assert.equal(result.surcharge, (result.tax * rate) / 100);
  }
});

test('미지원 날짜와 인수 채무 초과, 공제 한도 초과에는 세액을 표시하지 않는다', () => {
  for (const changes of [
    { date: '2025-12-31' },
    { date: '2028-01-01' },
    { date: '2026-02-29' },
    { debt: 400_000_000 },
    { history: [prior, prior] },
  ]) {
    assert.equal(estimate(changes).kind, 'unsupported');
  }
});

test('정확히 10년 전 받은 1천만원은 합산한다', () => {
  assert.equal(
    estimate({
      history: [
        { ...prior, date: '2016-03-12', amount: 10_000_000, basic: 10_000_000 },
      ],
    }).added,
    10_000_000
  );
});
