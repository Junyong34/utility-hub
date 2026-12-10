import assert from 'node:assert/strict';
import test from 'node:test';

import {
  calculateChecklistProgress,
  createEmptyPlannerState,
} from '../../tools/move-in-planner/public.ts';
import { digestSavedPlanner } from './saved-planner.ts';

const TODAY = '2026-12-10';

test('saved_planner_digest_is_null_when_nothing_is_stored_or_storage_is_unreadable', () => {
  assert.deepEqual(
    [null, '', '{not json', JSON.stringify({ hello: 'world' })].map(raw =>
      digestSavedPlanner(raw, TODAY)
    ),
    [null, null, null, null]
  );
});

test('saved_planner_digest_is_null_when_planner_was_opened_but_left_empty', () => {
  const raw = JSON.stringify(createEmptyPlannerState());

  assert.equal(digestSavedPlanner(raw, TODAY), null);
});

test('saved_planner_digest_shows_balance_dday_cash_and_todo_progress_when_user_entered_data', () => {
  const state = createEmptyPlannerState();
  state.basics.balanceDate = '2026-12-20';
  state.checklist.completedIds = ['registry-check'];
  const { totalCount } = calculateChecklistProgress(state.checklist);

  assert.deepEqual(digestSavedPlanner(JSON.stringify(state), TODAY), {
    balanceDday: 'D-10',
    cashNeeded: '0원',
    todoProgress: `1/${totalCount}`,
  });
});

test('saved_planner_digest_omits_dday_when_balance_date_is_not_set', () => {
  const state = createEmptyPlannerState();
  state.basics.unitLabel = '101동 1001호';

  assert.equal(
    digestSavedPlanner(JSON.stringify(state), TODAY)?.balanceDday,
    null
  );
});
