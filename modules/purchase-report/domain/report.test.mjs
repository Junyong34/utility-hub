import assert from 'node:assert/strict';
import test from 'node:test';

import {
  SAMPLE_FEASIBILITY_INPUT,
  SCENARIO_PRESETS,
  calculatePurchaseReport,
} from './report.ts';

test('feasibility benchmark matches −5,343,420 cash gap and +290,339 monthly surplus at 4% 400M loan', () => {
  const report = calculatePurchaseReport(SAMPLE_FEASIBILITY_INPUT);
  const base = report.scenarios.base;

  assert.equal(base.funds.cashGap, -5_343_420);
  assert.equal(base.monthlyCashflow.surplusWon, 290_339);
  assert.equal(base.monthlyCashflow.goalGapWon, -9_661);
  assert.equal(base.loanSchedule.firstMonthPaymentWon, 1_909_661);
  assert.ok(base.mortgageLimit !== null);
  assert.equal(base.mortgageLimit.commitmentAmount, 420_000_000);
  assert.ok(
    report.statusBadges.some(badge => badge.code === 'cash-shortage'),
    '현금 부족 배지가 포함되어야 합니다.'
  );
  assert.ok(
    report.statusBadges.some(badge => badge.code === 'monthly-goal-shortfall'),
    '월 목표 미달 배지가 포함되어야 합니다.'
  );
});

test('scenario presets apply non-cumulatively to original input and decompose monthly delta vs contingency delta', () => {
  assert.deepEqual(
    SCENARIO_PRESETS.map(preset => ({
      id: preset.id,
      rateDeltaPct: preset.rateDeltaPct,
      netIncomeDeltaRatio: preset.netIncomeDeltaRatio,
      livingCostDeltaRatio: preset.livingCostDeltaRatio,
      contingencyRatio: preset.contingencyRatio,
    })),
    [
      {
        id: 'base',
        rateDeltaPct: 0,
        netIncomeDeltaRatio: 0,
        livingCostDeltaRatio: 0,
        contingencyRatio: 5,
      },
      {
        id: 'conservative',
        rateDeltaPct: 1,
        netIncomeDeltaRatio: -0.1,
        livingCostDeltaRatio: 0.1,
        contingencyRatio: 10,
      },
      {
        id: 'crisis',
        rateDeltaPct: 2,
        netIncomeDeltaRatio: -0.2,
        livingCostDeltaRatio: 0.2,
        contingencyRatio: 15,
      },
    ]
  );

  const first = calculatePurchaseReport(SAMPLE_FEASIBILITY_INPUT);
  const second = calculatePurchaseReport(SAMPLE_FEASIBILITY_INPUT);

  assert.deepEqual(first.scenarios.conservative, second.scenarios.conservative);
  assert.equal(
    first.scenarios.conservative.monthlyCashflow.rateDeltaFromBaseWon < 0,
    true
  );
  assert.equal(
    first.scenarios.conservative.monthlyCashflow.incomeDeltaFromBaseWon,
    -550_000
  );
  assert.equal(
    first.scenarios.conservative.monthlyCashflow.livingCostDeltaFromBaseWon < 0,
    true
  );
  assert.equal(
    first.scenarios.conservative.funds.contingencyDeltaFromBaseWon > 0,
    true
  );
});

test('withholds mortgage limit judgment and eligibility verdict on 2027-01-01 while preserving manual loan repayment', () => {
  const report = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    applicationDate: '2027-01-01',
  });

  assert.equal(report.policyScope.canJudgeMortgageLimit, false);
  assert.equal(report.scenarios.base.mortgageLimit, null);
  assert.equal(
    report.scenarios.base.loanSchedule.firstMonthPaymentWon,
    1_909_661
  );
  assert.ok(
    report.statusBadges.some(badge => badge.code === 'policy-unverified')
  );
  assert.ok(!report.statusBadges.some(badge => badge.code === 'sufficient'));
});

test('does not count expected inflow toward available cash before balance when timing is same-day-unknown or after-balance', () => {
  const beforeBalance = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    heldCashWon: 180_000_000,
    emergencyFundWon: 0,
    expectedInflowWon: 50_000_000,
    inflowTiming: 'before-balance',
  });
  const sameDayUnknown = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    heldCashWon: 180_000_000,
    emergencyFundWon: 0,
    expectedInflowWon: 50_000_000,
    inflowTiming: 'same-day-unknown',
  });

  assert.equal(
    beforeBalance.scenarios.base.availableCashBeforeBalanceWon,
    230_000_000
  );
  assert.equal(
    sameDayUnknown.scenarios.base.availableCashBeforeBalanceWon,
    180_000_000
  );
  assert.equal(
    sameDayUnknown.scenarios.base.funds.cashGap,
    beforeBalance.scenarios.base.funds.cashGap - 50_000_000
  );
  assert.ok(
    sameDayUnknown.statusBadges.some(
      badge => badge.code === 'inflow-order-unconfirmed'
    )
  );
});

test('blocks sufficient verdict when required fields are missing or debt status is unanswered', () => {
  const report = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    heldCashWon: 500_000_000,
    debtStatus: 'unanswered',
  });

  assert.ok(!report.statusBadges.some(badge => badge.code === 'sufficient'));
  assert.ok(report.statusBadges.some(badge => badge.code === 'missing-inputs'));
});

test('does not double-subtract defense fund between mortgage limit and home buying funds', () => {
  const report = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    hasDefenseFundInsurance: false,
  });

  assert.ok(report.scenarios.base.mortgageLimit !== null);
  const defenseFund = report.scenarios.base.mortgageLimit.defenseFundAmount;
  assert.ok(defenseFund > 0);
  assert.equal(report.scenarios.base.funds.cashGap, -5_343_420 - defenseFund);
});
