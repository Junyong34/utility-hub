import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildBalanceChartData,
  calculateBalanceSummary,
  calculatePaymentShares,
  moveItem,
  summarizePayments,
} from '../public.ts';

const item = (id, amount) => ({ id, label: id, amount });

test('잔금 요약은 납부할 잔금(①−②)과 잔금 필요 현금(③−④)을 계산한다', () => {
  const summary = calculateBalanceSummary({
    total: [item('분양가', 600_000_000), item('옵션', 20_000_000)],
    paid: [item('계약금', 62_000_000), item('중도금', 0)],
    upcoming: [
      item('잔금', 186_000_000),
      item('중도금 대출 상환', 372_000_000),
    ],
    loan: [item('집단대출', 400_000_000)],
  });

  assert.deepEqual(summary, {
    totalPrice: 620_000_000,
    paidAmount: 62_000_000,
    upcomingAmount: 558_000_000,
    loanAmount: 400_000_000,
    balanceDue: 558_000_000,
    cashNeeded: 158_000_000,
    mismatchAmount: 0,
    hasMismatch: false,
    hasInput: true,
  });
});

test('잔금 요약은 ③ 합계가 ①−②와 다를 때 차액과 함께 불일치를 알린다', () => {
  const summary = calculateBalanceSummary({
    total: [item('매매가', 500_000_000)],
    paid: [item('계약금', 50_000_000)],
    upcoming: [item('잔금', 460_000_000)],
    loan: [],
  });

  assert.equal(summary.hasMismatch, true);
  assert.equal(summary.mismatchAmount, 10_000_000);
});

test('잔금 요약은 아무 금액도 입력하지 않았으면 불일치 경고를 띄우지 않는다', () => {
  const summary = calculateBalanceSummary({
    total: [item('분양가', 0)],
    paid: [],
    upcoming: [],
    loan: [],
  });

  assert.equal(summary.hasInput, false);
  assert.equal(summary.hasMismatch, false);
});

function createRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 1_103_515_245 + 12_345) % 2_147_483_648;
    return value / 2_147_483_648;
  };
}

test('잔금 불일치 경고는 임의 입력에서도 ③이 ①−②와 같을 때만 꺼진다 (property)', () => {
  const random = createRandom(20261210);
  const randomItems = prefix =>
    Array.from({ length: Math.floor(random() * 4) }, (_, index) =>
      item(`${prefix}-${index}`, Math.floor(random() * 1_000) * 1_000_000)
    );

  for (let run = 0; run < 300; run += 1) {
    const groups = {
      total: [
        item('total', Math.floor(random() * 1_000 + 1) * 1_000_000),
        ...randomItems('t'),
      ],
      paid: randomItems('p'),
      upcoming: randomItems('u'),
      loan: randomItems('l'),
    };
    const sum = list => list.reduce((total, entry) => total + entry.amount, 0);
    const summary = calculateBalanceSummary(groups);
    const expectedDue = sum(groups.total) - sum(groups.paid);

    assert.equal(summary.balanceDue, expectedDue);
    assert.equal(summary.cashNeeded, sum(groups.upcoming) - sum(groups.loan));
    assert.equal(summary.hasMismatch, sum(groups.upcoming) !== expectedDue);
  }
});

test('납부 현황 차트는 음수 현금을 0으로 보여준다', () => {
  const summary = calculateBalanceSummary({
    total: [item('매매가', 100)],
    paid: [item('계약금', 10)],
    upcoming: [item('잔금', 90)],
    loan: [item('대출', 120)],
  });

  assert.deepEqual(buildBalanceChartData(summary), [
    { id: 'paid', label: '이미 낸 금액', value: 10 },
    { id: 'loan', label: '대출 실행', value: 120 },
    { id: 'cash', label: '내 현금', value: 0 },
  ]);
});

test('납부 내역 요약은 대출금 건과 내 부담 건, 확인 건수를 나눠 센다', () => {
  const payment = (amount, payer, confirmed) => ({
    id: `${amount}`,
    label: '',
    bank: '',
    accountNumber: '',
    amount,
    payer,
    confirmed,
    memo: '',
  });

  assert.deepEqual(
    summarizePayments([
      payment(300, 'loan', true),
      payment(200, 'loan', false),
      payment(50, 'self', true),
    ]),
    {
      totalCount: 3,
      confirmedCount: 2,
      totalAmount: 550,
      loanAmount: 500,
      selfAmount: 50,
    }
  );
});

const paymentSummary = overrides => ({
  totalCount: 0,
  confirmedCount: 0,
  totalAmount: 0,
  loanAmount: 0,
  selfAmount: 0,
  ...overrides,
});

test('납부 비율은 반올림해도 대출금과 내 돈의 합이 100이다', () => {
  assert.deepEqual(
    calculatePaymentShares(
      paymentSummary({
        totalCount: 3,
        confirmedCount: 1,
        totalAmount: 200,
        loanAmount: 131,
        selfAmount: 69,
      })
    ),
    { loanPercent: 66, selfPercent: 34, confirmedPercent: 33 }
  );
});

test('납부 비율은 납부 건이 없으면 모두 0이다', () => {
  assert.deepEqual(calculatePaymentShares(paymentSummary()), {
    loanPercent: 0,
    selfPercent: 0,
    confirmedPercent: 0,
  });
});

test('항목 순서 변경은 이웃과 자리를 바꾸고 범위를 넘으면 그대로 둔다', () => {
  assert.deepEqual(moveItem(['a', 'b', 'c'], 2, -1), ['a', 'c', 'b']);
  assert.deepEqual(moveItem(['a', 'b', 'c'], 0, -1), ['a', 'b', 'c']);
});
