import assert from 'node:assert/strict';
import test from 'node:test';

import { ITEM_KINDS, getItemKind } from './item-kinds.ts';
import { ITEMS } from './items.ts';

test('모든 품목은 종류 하나에 속하고 비어 있는 종류는 없다', () => {
  const used = new Set(ITEMS.map(({ id }) => getItemKind(id)));
  assert.ok(!used.has(null), '종류가 없는 품목이 있다');
  assert.deepEqual(
    ITEM_KINDS.map(({ id }) => id).filter(id => !used.has(id)),
    []
  );
});

test('품목 98종을 종류별로 나눠 보여준다', () => {
  const counts = Object.fromEntries(ITEM_KINDS.map(({ id }) => [id, 0]));
  for (const { id } of ITEMS) counts[getItemKind(id)] += 1;
  assert.deepEqual(counts, {
    seating: 8,
    bed: 7,
    table: 7,
    wardrobe: 6,
    storage: 18,
    'kitchen-appliance': 9,
    'laundry-cleaning': 6,
    climate: 8,
    screen: 6,
    living: 23,
  });
});
