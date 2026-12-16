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
