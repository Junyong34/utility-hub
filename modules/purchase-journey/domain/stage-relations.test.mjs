import assert from 'node:assert/strict';
import test from 'node:test';

import { STAGE_RELATIONS } from './stage-relations.ts';

test('related_stage_shortcut_always_leads_to_a_different_stage', () => {
  for (const [stageId, { before, after }] of Object.entries(STAGE_RELATIONS)) {
    for (const item of [...before, ...after]) {
      assert.notEqual(item.stageId, stageId, `${stageId}: ${item.name}`);
    }
  }
});

test('sequence_starts_at_an_item_that_has_a_next_item_in_the_same_group', () => {
  for (const [stageId, relation] of Object.entries(STAGE_RELATIONS)) {
    if (!relation.sequence) continue;
    const starts = [relation.before, relation.after]
      .flatMap(items => items.slice(0, -1))
      .map(item => item.id);
    assert.ok(starts.includes(relation.sequence.fromId), stageId);
  }
});
