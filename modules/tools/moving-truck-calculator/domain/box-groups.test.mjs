import assert from 'node:assert/strict';
import test from 'node:test';
import { groupBoxes } from './box-groups.ts';
import { MOVING_DATA } from './data.ts';

const groups = groupBoxes(MOVING_DATA.boxPresets);

test('이사업체에서 많이 쓰는 박스를 크기와 함께 먼저 보여준다', () => {
  assert.deepEqual(
    groups.movers.map(({ variant }) => [
      variant.id,
      ...Object.values(variant.size),
    ]),
    [
      ['danpla-medium', 600, 410, 470],
      ['danpla-large', 700, 450, 500],
      ['crate-large', 725, 470, 330],
    ]
  );
});

test('모든 박스는 한 묶음에만 들어간다', () => {
  const ids = [
    ...groups.movers.map(({ variant }) => variant),
    ...groups.paper,
    ...groups.others,
  ].map(({ id }) => id);
  assert.deepEqual(
    ids.toSorted(),
    MOVING_DATA.boxPresets.map(({ id }) => id).toSorted()
  );
});
