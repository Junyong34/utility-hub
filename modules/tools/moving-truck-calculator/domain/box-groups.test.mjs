import assert from 'node:assert/strict';
import test from 'node:test';
import { getMoverBoxUse, sortBoxes } from './box-groups.ts';
import { MOVING_DATA } from './data.ts';

const boxes = sortBoxes(MOVING_DATA.boxPresets);

test('이사업체에서 많이 쓰는 박스를 먼저, 종이 박스를 그다음에 보여준다', () => {
  assert.deepEqual(
    boxes.slice(0, 3).map(({ id, size }) => [id, ...Object.values(size)]),
    [
      ['danpla-medium', 600, 410, 470],
      ['danpla-large', 700, 450, 500],
      ['crate-large', 725, 470, 330],
    ]
  );
  assert.match(boxes[3].id, /^box-/);
});

test('순서를 바꿔도 박스가 빠지거나 겹치지 않는다', () => {
  assert.deepEqual(
    boxes.map(({ id }) => id).toSorted(),
    MOVING_DATA.boxPresets.map(({ id }) => id).toSorted()
  );
});

test('많이 쓰는 박스에만 쓰임새를 알려준다', () => {
  assert.equal(getMoverBoxUse('danpla-medium'), '가장 많이 쓰는 기본 크기');
  assert.equal(getMoverBoxUse('box-medium'), null);
});
