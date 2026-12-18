import assert from 'node:assert/strict';
import test from 'node:test';

import { buildCashflowTimeline } from './cashflow-timeline.ts';
import { SAMPLE_FEASIBILITY_INPUT, calculatePurchaseReport } from './report.ts';

test('timeline ending balance matches home-buying cashGap without double-counting loan or contingency reserve', () => {
  const report = calculatePurchaseReport(SAMPLE_FEASIBILITY_INPUT);
  const timeline = report.scenarios.base.cashflowTimeline;

  assert.equal(timeline.status, 'calculated');
  assert.equal(timeline.endingBalanceWon, report.scenarios.base.funds.cashGap);
  assert.equal(timeline.endingBalanceWon, -5_448_840);
  assert.equal(timeline.loanNetInflowWon, 400_000_000);
  assert.equal(
    timeline.events.some(event => event.id === 'outflow-contingency'),
    false,
    '예비비는 시작 시 별도 확보하며 잔금 지출 이벤트와 중복되지 않아야 합니다.'
  );
  assert.equal(timeline.firstShortageDate, '2027-02-25');
  assert.equal(timeline.lowestBalanceDate, '2027-02-25');
  assert.equal(timeline.lowestBalanceWon, -5_448_840);
});

test('deducts defense fund only once from loan net inflow when uninsured and matches cashGap', () => {
  const report = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    hasDefenseFundInsurance: false,
  });
  const timeline = report.scenarios.base.cashflowTimeline;

  assert.equal(timeline.loanNetInflowWon, 400_000_000 - 48_000_000);
  assert.equal(timeline.endingBalanceWon, report.scenarios.base.funds.cashGap);
  assert.equal(timeline.endingBalanceWon, -5_448_840 - 48_000_000);
});

test('subtracts paidDownPaymentWon exactly once across down payment, interim payment, and balance', () => {
  const partialPaidReport = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    paidDownPaymentWon: 60_000_000,
    interimPaymentWon: 120_000_000,
    interimDate: '2027-01-20',
  });
  const partialTimeline = partialPaidReport.scenarios.base.cashflowTimeline;

  assert.equal(partialTimeline.paidAmountAppliedWon, 60_000_000);
  assert.equal(
    partialTimeline.endingBalanceWon,
    partialPaidReport.scenarios.base.funds.cashGap
  );
  assert.equal(
    partialTimeline.events.some(event => event.id === 'outflow-down-payment'),
    false,
    '전액 기납부한 계약금은 미납 지출 목록에서 제외되어야 합니다.'
  );

  const overDownPaymentReport = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    paidDownPaymentWon: 80_000_000,
    interimPaymentWon: 120_000_000,
    interimDate: '2027-01-20',
  });
  const overTimeline = overDownPaymentReport.scenarios.base.cashflowTimeline;
  assert.equal(overTimeline.paidAmountAppliedWon, 80_000_000);
  assert.equal(
    overTimeline.endingBalanceWon,
    overDownPaymentReport.scenarios.base.funds.cashGap
  );
  const interimEvent = overTimeline.events.find(
    event => event.id === 'outflow-interim'
  );
  assert.ok(interimEvent);
  assert.equal(interimEvent.amountWon, 100_000_000);
});

test('detects interim shortage and delayed loan disbursement temporary shortage by exact event dates', () => {
  const interimShortageReport = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    heldCashWon: 120_000_000,
    interimPaymentWon: 100_000_000,
    interimDate: '2027-01-20',
    expectedInflowWon: 150_000_000,
    inflowTiming: 'before-balance',
    expectedInflowDate: '2027-02-15',
  });
  const interimTimeline = interimShortageReport.scenarios.base.cashflowTimeline;

  assert.equal(interimTimeline.status, 'calculated');
  assert.equal(interimTimeline.firstShortageDate, '2027-01-20');
  assert.equal(interimTimeline.endingBalanceWon > 0, true);

  const delayedLoanReport = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    heldCashWon: 250_000_000,
    loanDisbursementDate: '2027-02-22',
  });
  const delayedLoanTimeline = delayedLoanReport.scenarios.base.cashflowTimeline;

  assert.equal(delayedLoanTimeline.status, 'calculated');
  assert.equal(delayedLoanTimeline.firstShortageDate, '2027-02-20');
  assert.ok((delayedLoanTimeline.lowestBalanceWon ?? 0) < -300_000_000);
  assert.ok(delayedLoanTimeline.endingBalanceWon > 0);
});

test('withholds shortage date and lowest balance when required schedule dates are missing', () => {
  const report = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    contractDate: '',
    balanceDate: '',
  });
  const timeline = report.scenarios.base.cashflowTimeline;

  assert.equal(timeline.status, 'missing-dates');
  assert.equal(timeline.firstShortageDate, null);
  assert.equal(timeline.lowestBalanceDate, null);
  assert.equal(timeline.lowestBalanceWon, null);
  assert.equal(timeline.endingBalanceWon, report.scenarios.base.funds.cashGap);
  assert.ok(timeline.unconfirmedChecks.length >= 2);
});

test('withholds shortage date and excludes expected inflow when same-day order is unconfirmed', () => {
  const report = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    expectedInflowWon: 50_000_000,
    inflowTiming: 'same-day-unknown',
  });
  const timeline = report.scenarios.base.cashflowTimeline;

  assert.equal(timeline.status, 'unconfirmed-order');
  assert.equal(timeline.unconfirmedInflowWon, 50_000_000);
  assert.equal(timeline.firstShortageDate, null);
  assert.equal(timeline.lowestBalanceWon, null);
  assert.equal(timeline.endingBalanceWon, report.scenarios.base.funds.cashGap);
  assert.ok(
    timeline.unconfirmedChecks.some(text => text.includes('입금 순서'))
  );
});

test('reserves higher contingency upfront in conservative scenario without duplicating contingency outflow', () => {
  const report = calculatePurchaseReport(SAMPLE_FEASIBILITY_INPUT);
  const baseTimeline = report.scenarios.base.cashflowTimeline;
  const conservativeTimeline = report.scenarios.conservative.cashflowTimeline;

  assert.ok(
    conservativeTimeline.contingencyReserveWon >
      baseTimeline.contingencyReserveWon
  );
  assert.equal(
    conservativeTimeline.endingBalanceWon,
    report.scenarios.conservative.funds.cashGap
  );

  const direct = buildCashflowTimeline({
    purchasePriceWon: 500_000_000,
    heldCashWon: 200_000_000,
    emergencyFundWon: 20_000_000,
    paidDownPaymentWon: 0,
    desiredLoanWon: 300_000_000,
    hasDefenseFundInsurance: true,
    regionalDefenseFundWon: 55_000_000,
    expectedInflowWon: 0,
    inflowTiming: 'before-balance',
    breakdown: report.scenarios.base.funds.breakdown,
    schedule: {
      contractDate: '2026-12-20',
      balanceDate: '2027-02-20',
    },
  });
  assert.equal(direct.startingCashWon, 180_000_000);
});

test('withholds balances and shortage date when held cash is unanswered even if every date is set', () => {
  const report = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    heldCashWon: null,
  });
  const timeline = report.scenarios.base.cashflowTimeline;

  assert.equal(timeline.status, 'missing-cash');
  assert.equal(timeline.startingCashWon, null);
  assert.equal(timeline.endingBalanceWon, null);
  assert.equal(timeline.lowestBalanceWon, null);
  assert.equal(timeline.firstShortageDate, null);
  assert.ok(
    timeline.unconfirmedChecks.some(text => text.includes('보유 현금'))
  );
});

test('marks before-balance inflow on balanceDate itself as unconfirmed-order and withholds lowest balance', () => {
  const report = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    expectedInflowWon: 50_000_000,
    inflowTiming: 'before-balance',
    balanceDate: '2027-02-20',
    expectedInflowDate: '2027-02-20',
  });
  const timeline = report.scenarios.base.cashflowTimeline;

  assert.equal(timeline.status, 'unconfirmed-order');
  assert.equal(timeline.lowestBalanceWon, null);
  assert.equal(timeline.firstShortageDate, null);
  assert.equal(timeline.unconfirmedInflowWon, 50_000_000);
});

test('reflects after-balance inflow once on its scheduled date when date is after balanceDate', () => {
  const report = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    expectedInflowWon: 50_000_000,
    inflowTiming: 'after-balance',
    balanceDate: '2027-02-20',
    expectedInflowDate: '2027-02-26',
  });
  const timeline = report.scenarios.base.cashflowTimeline;

  assert.equal(timeline.status, 'calculated');
  assert.equal(timeline.afterBalanceInflowWon, 50_000_000);
  assert.equal(timeline.endingBalanceWon, 44_551_160);
  assert.equal(
    timeline.events.filter(event => event.id === 'inflow-expected').length,
    1
  );
});
