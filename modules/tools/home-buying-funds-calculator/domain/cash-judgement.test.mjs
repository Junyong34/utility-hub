import assert from 'node:assert/strict';
import test from 'node:test';

import { calculateHomeBuyingFunds, resolveCashJudgement } from '../public.ts';

function createInput(overrides = {}) {
  return {
    salePrice: 300_000_000,
    loanAmount: 0,
    currentCash: 0,
    downPaymentRatio: 10,
    hasDefenseFund: false,
    hasDownPaymentPaid: false,
    isAdjustedArea: false,
    houseCount: 0,
    isOver85m2: false,
    isFirstTime: false,
    isTempTwoHouse: false,
    standardPrice: 210_000_000,
    regionalType: 'seoul',
    brokerageFeePreset: 'auto',
    lawyerFeePreset: 'auto',
    cleaningFeePreset: 'none',
    movingFeePreset: 'small',
    interiorFeePreset: 'none',
    contingencyRatio: 5,
    ...overrides,
  };
}

function sumExtraCosts(breakdown) {
  return breakdown
    .filter(item => item.id !== 'down-payment' && item.id !== 'balance')
    .reduce((sum, item) => sum + item.amount, 0);
}

test('대출금이 매매가를 넘어도 남는 대출금으로 세금·부대비용을 상쇄하지 않는다', () => {
  const result = calculateHomeBuyingFunds(
    createInput({ loanAmount: 500_000_000 })
  );

  assert.equal(result.minRequiredCash, sumExtraCosts(result.breakdown));
  assert.equal(result.minRequiredCash, 7_544_460);
  assert.equal(result.loanExcessAmount, 200_000_000);
});

test('방공제를 뺀 실수령액이 매매가 이하면 대출금 초과로 보지 않는다', () => {
  const result = calculateHomeBuyingFunds(
    createInput({ loanAmount: 340_000_000, hasDefenseFund: true })
  );

  assert.equal(result.loanExcessAmount, 0);
});

test('대출금이 매매가와 같으면 세금·부대비용만 필요하고 초과로 보지 않는다', () => {
  const result = calculateHomeBuyingFunds(
    createInput({ loanAmount: 300_000_000 })
  );

  assert.equal(result.loanExcessAmount, 0);
  assert.equal(result.minRequiredCash, sumExtraCosts(result.breakdown));
});

const findBalance = result =>
  result.breakdown.find(item => item.id === 'balance');

test('계약금과 대출금의 합이 매매가를 넘으면 넘는 금액을 알리고 잔금을 확인 대상으로 표시한다', () => {
  const result = calculateHomeBuyingFunds(
    createInput({ loanAmount: 290_000_000 })
  );
  const balance = findBalance(result);

  assert.equal(result.balanceExcessAmount, 20_000_000);
  assert.equal(balance.confidence, 'review');
  assert.match(balance.note, /계약금과 대출금.*20,000,000원/);
  assert.equal(
    result.minRequiredCash,
    10_000_000 + sumExtraCosts(result.breakdown)
  );
});

test('계약금과 대출금의 합이 매매가와 같으면 잔금 0원을 정상 조건으로 본다', () => {
  const result = calculateHomeBuyingFunds(
    createInput({ loanAmount: 270_000_000 })
  );

  assert.equal(result.balanceExcessAmount, 0);
  assert.equal(findBalance(result).amount, 0);
  assert.equal(findBalance(result).confidence, 'high');
});

const judgement = overrides =>
  resolveCashJudgement({
    totalPrice: 500_000_000,
    loanExcessAmount: 0,
    requiredCash: 200_000_000,
    currentCash: 0,
    isCurrentCashEntered: false,
    ...overrides,
  });

test('매매가를 넣기 전에는 부족·여유를 판정하지 않는다', () => {
  assert.deepEqual(judgement({ totalPrice: 0, currentCash: 10_000_000 }), {
    status: 'awaiting-price',
  });
});

test('대출금이 매매가를 넘으면 충족 판정을 보류한다', () => {
  assert.deepEqual(
    judgement({ loanExcessAmount: 1, currentCash: 900_000_000 }),
    { status: 'loan-exceeds-price' }
  );
});

test('보유 현금을 입력하지 않았으면 필요한 현금만 알린다', () => {
  assert.deepEqual(judgement(), { status: 'awaiting-cash' });
});

test('보유 현금 0원을 직접 입력하면 전액 부족으로 판정한다', () => {
  assert.deepEqual(judgement({ isCurrentCashEntered: true }), {
    status: 'shortage',
    amount: 200_000_000,
  });
});

test('보유 현금이 필요한 현금보다 많거나 같으면 여유·일치로 판정한다', () => {
  assert.deepEqual(judgement({ currentCash: 250_000_000 }), {
    status: 'surplus',
    amount: 50_000_000,
  });
  assert.deepEqual(judgement({ currentCash: 200_000_000 }), {
    status: 'exact',
  });
});
