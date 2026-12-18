import assert from 'node:assert/strict';
import test from 'node:test';

import { SAMPLE_FEASIBILITY_INPUT } from './report.ts';
import { resolveCompletedSteps } from './step-completion.ts';

const UNANSWERED_INPUT = {
  ...SAMPLE_FEASIBILITY_INPUT,
  heldCashWon: null,
  annualIncomeWon: null,
  monthlyNetIncomeWon: null,
  debtStatus: 'unanswered',
  monthlyLivingCostWon: null,
};

test('default price and loan do not count as completed steps until the user confirms them', () => {
  assert.deepEqual(resolveCompletedSteps(UNANSWERED_INPUT, new Set()), []);
  assert.deepEqual(
    resolveCompletedSteps(UNANSWERED_INPUT, new Set([1, 4])),
    [1, 4]
  );
});

test('personal steps complete only when answered, regardless of confirmation', () => {
  assert.deepEqual(
    resolveCompletedSteps(UNANSWERED_INPUT, new Set([2, 3, 5])),
    []
  );
  assert.deepEqual(
    resolveCompletedSteps(
      { ...SAMPLE_FEASIBILITY_INPUT, heldCashWon: 0 },
      new Set()
    ),
    [2, 3, 5]
  );
});

test('distinguishes unanswered, none, incomplete has-debt, all-zero recheck, and valid overdraft-only debt for step 3', () => {
  const baseWithCash = {
    ...SAMPLE_FEASIBILITY_INPUT,
    heldCashWon: 300_000_000,
    existingLoanBalanceWon: null,
    existingLoans: [],
    existingMonthlyDebtPaymentWon: null,
    overdraftLimitWon: null,
  };

  assert.equal(
    resolveCompletedSteps(
      { ...baseWithCash, debtStatus: 'unanswered' },
      new Set()
    ).includes(3),
    false
  );
  assert.equal(
    resolveCompletedSteps(
      { ...baseWithCash, debtStatus: 'none' },
      new Set()
    ).includes(3),
    true
  );
  assert.equal(
    resolveCompletedSteps(
      { ...baseWithCash, debtStatus: 'has-debt' },
      new Set()
    ).includes(3),
    false
  );
  assert.equal(
    resolveCompletedSteps(
      {
        ...baseWithCash,
        debtStatus: 'has-debt',
        existingMonthlyDebtPaymentWon: 800_000,
      },
      new Set()
    ).includes(3),
    false
  );
  assert.equal(
    resolveCompletedSteps(
      {
        ...baseWithCash,
        debtStatus: 'has-debt',
        existingLoanBalanceWon: 30_000_000,
        overdraftLimitWon: 0,
        existingMonthlyDebtPaymentWon: null,
      },
      new Set()
    ).includes(3),
    false
  );
  assert.equal(
    resolveCompletedSteps(
      {
        ...baseWithCash,
        debtStatus: 'has-debt',
        existingLoanBalanceWon: 0,
        overdraftLimitWon: 0,
        existingMonthlyDebtPaymentWon: 0,
      },
      new Set()
    ).includes(3),
    false
  );
  assert.equal(
    resolveCompletedSteps(
      {
        ...baseWithCash,
        debtStatus: 'has-debt',
        existingLoanBalanceWon: 0,
        overdraftLimitWon: 30_000_000,
        existingMonthlyDebtPaymentWon: 0,
      },
      new Set()
    ).includes(3),
    true
  );
  assert.equal(
    resolveCompletedSteps(
      {
        ...baseWithCash,
        debtStatus: 'has-debt',
        existingLoanBalanceWon: 30_000_000,
        overdraftLimitWon: 0,
        existingMonthlyDebtPaymentWon: 550_000,
      },
      new Set()
    ).includes(3),
    true
  );
});
