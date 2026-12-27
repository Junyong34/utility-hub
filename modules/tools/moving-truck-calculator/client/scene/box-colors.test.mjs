import assert from 'node:assert/strict';
import test from 'node:test';

import { BOX_COLORS } from './box-colors.ts';
import { ITEM_SHAPES } from './item-shape.ts';

test('박스 색상표는 실제로 있는 모양만 다루고 색 ID와 색상값이 종류 안에서 겹치지 않는다', () => {
  assert.deepEqual(Object.keys(BOX_COLORS).sort(), [
    'carton',
    'danplaBox',
    'livingBox',
    'plasticCrate',
  ]);
  for (const [shape, colors] of Object.entries(BOX_COLORS)) {
    assert.ok(shape in ITEM_SHAPES, shape);
    assert.equal(new Set(colors.map(({ id }) => id)).size, colors.length);
    assert.equal(new Set(colors.map(({ hex }) => hex)).size, colors.length);
    for (const { hex } of colors) assert.match(hex, /^#[0-9a-f]{6}$/);
  }
});
