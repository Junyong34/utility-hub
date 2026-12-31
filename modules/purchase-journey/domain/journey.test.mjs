import assert from 'node:assert/strict';
import test from 'node:test';

import {
  DEFAULT_STAGE_INDEX,
  JOURNEY_STAGES,
  findStageIndexByHash,
  selectQuickStartLinks,
  stepJourneyStageIndex,
} from './journey.ts';

test('address_anchor_opens_its_stage_and_unknown_anchor_is_ignored', () => {
  assert.equal(findStageIndexByHash('#budget'), 0);
  assert.equal(findStageIndexByHash('#closing'), DEFAULT_STAGE_INDEX);
  assert.equal(findStageIndexByHash('#refinance'), null);
  assert.equal(findStageIndexByHash(''), null);
});

test('costs_paid_only_with_a_loan_are_marked_as_conditional', () => {
  const loanCosts = JOURNEY_STAGES.flatMap(stage => stage.costs).filter(cost =>
    /대출 약정|원리금|갈아타기/.test(cost.label)
  );

  assert.equal(loanCosts.length, 3);
  assert.ok(loanCosts.every(cost => cost.note?.endsWith('때만')));
});

test('quick_start_links_leave_out_conditional_calculators_and_add_stage_pages', () => {
  const labels = Object.fromEntries(
    JOURNEY_STAGES.map(stage => [
      stage.id,
      selectQuickStartLinks(stage).map(link => link.label),
    ])
  );

  assert.deepEqual(labels, {
    budget: ['필요한 현금'],
    loan: ['월 상환액', '은행별 공시 금리'],
    contract: ['필요한 현금'],
    closing: ['취득세'],
    move: ['이사 준비'],
    after: ['보유세'],
  });
});

test('stepJourneyStageIndex_wraps_around_at_both_ends', () => {
  assert.equal(stepJourneyStageIndex(0, 1), 1);
  assert.equal(stepJourneyStageIndex(5, 1), 0);
  assert.equal(stepJourneyStageIndex(0, -1), 5);
  assert.equal(stepJourneyStageIndex(2, -1), 1);
  assert.equal(stepJourneyStageIndex(0, 1, 0), 0);
});
