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
