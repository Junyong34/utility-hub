import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createDefaultMovingBudgetState,
  createEmptyPlannerState,
  hasLegacyQuery,
  migrateLegacyBudgetState,
  readLegacyQuery,
  serializeAssetsForQuery,
  serializeChecklistProgressForQuery,
  serializeCustomItemsForQuery,
  serializeTemplateItemsForQuery,
} from '../public.ts';

function legacyQuery() {
  const legacy = createDefaultMovingBudgetState();
  legacy.assets.loan = 300_000_000;
  legacy.templateItems.apartmentPrice.amount = 650_000_000;
  legacy.templateItems.cleaning.amount = 500_000;
  legacy.templateItems.grout.amount = 1_200_000;
  legacy.checklistProgress = ['grout'];
  legacy.customItems = [
    { id: 'my-item', groupId: 'move-in-costs', label: '커튼', amount: 800_000 },
  ];

  return {
    mba: serializeAssetsForQuery(legacy.assets),
    mbt: serializeTemplateItemsForQuery(legacy.templateItems),
    mbc: serializeChecklistProgressForQuery(legacy.checklistProgress),
    mbx: serializeCustomItemsForQuery(legacy.customItems),
  };
}

test('기존 home-check 주소의 파라미터가 있을 때만 이전 대상으로 본다', () => {
  assert.equal(hasLegacyQuery({}), false);
  assert.equal(hasLegacyQuery({ mba: null, mbt: '' }), false);
  assert.equal(hasLegacyQuery(legacyQuery()), true);
});

test('기존 URL 상태는 잔금 ①·④와 부대비용으로 옮겨진다', () => {
  const migrated = migrateLegacyBudgetState(
    readLegacyQuery(legacyQuery()),
    createEmptyPlannerState(),
    '2026-12-10T00:00:00.000Z'
  );

  assert.equal(migrated.balance.groups.total[0].amount, 650_000_000);
  assert.equal(migrated.balance.groups.loan[0].amount, 300_000_000);
  assert.deepEqual(
    migrated.costs.map(cost => [cost.label, cost.estimated, cost.done]),
    [
      ['입주청소', 500_000, false],
      ['줄눈', 1_200_000, true],
      ['커튼', 800_000, false],
    ]
  );
  assert.equal(migrated.meta.legacyImportedAt, '2026-12-10T00:00:00.000Z');
});
