import assert from 'node:assert/strict';
import test from 'node:test';

import { VEHICLES } from '../../domain/vehicles.ts';
import { buildTruckOutline } from './truck-outline.ts';

const outlines = VEHICLES.map(buildTruckOutline);

test('톤수가 커질수록 아이콘의 길이와 높이가 함께 커진다', () => {
  const [light, medium, heavy] = outlines;
  for (const side of ['lengthMm', 'heightMm']) {
    assert.ok(light[side] < medium[side]);
    assert.ok(medium[side] < heavy[side]);
  }
});

test('모든 선은 아이콘 테두리 안에 있고 캡이 왼쪽에 온다', () => {
  for (const { layers, lengthMm, heightMm } of outlines) {
    for (const { path } of layers) {
      const values = path.match(/-?\d+(?:\.\d+)?/g).map(Number);
      assert.ok(Math.min(...values) >= 0);
      assert.ok(Math.max(...values) <= Math.max(lengthMm, heightMm));
    }
    const glass = layers.find(({ tone }) => tone === 'glass');
    const xs = glass.path.match(/[ML](\d+)/g).map(text => +text.slice(1));
    assert.ok(Math.max(...xs) < lengthMm / 2);
  }
});
