import assert from 'node:assert/strict';
import test from 'node:test';

import { buildFloorModel } from '../../modules/tools/moving-truck-calculator/client/scene/scene-model.ts';
import { smoothParts } from './smooth-parts.mjs';

function partsOf(itemId, [widthMm, depthMm, heightMm]) {
  const { placed } = buildFloorModel([
    {
      id: itemId,
      rowId: itemId,
      itemId,
      label: itemId,
      packedSize: { widthMm, depthMm, heightMm },
    },
  ]);
  return placed[0].parts.map(({ box, tone }) => ({ ...box, tone }));
}

const extentOf = parts =>
  [0, 1, 2].map(axis => [
    Math.min(...parts.map(p => p.center[axis] - p.size[axis] / 2)),
    Math.max(...parts.map(p => p.center[axis] + p.size[axis] / 2)),
  ]);

test('자전거는 뚫린 바퀴 두 개와 끊기지 않는 비스듬한 뼈대가 된다', () => {
  const smooth = smoothParts(partsOf('bicycle', [1700, 600, 1000]));
  assert.equal(smooth.filter(({ hole }) => hole > 0).length, 2);
  assert.equal(smooth.filter(({ tilt }) => tilt).length, 6);
});

test('유모차는 네 바퀴와 좌우 뼈대가 각각 하나로 이어진다', () => {
  const smooth = smoothParts(partsOf('stroller', [900, 500, 1050]));
  assert.equal(
    smooth.filter(({ roundAxis }) => roundAxis !== undefined).length,
    4
  );
  assert.ok(smooth.filter(({ tilt }) => tilt).length >= 4);
});

test('눕혀 만 러그의 몸통과 끈은 원기둥이 된다', () => {
  const smooth = smoothParts(partsOf('rug', [1720, 200, 200]));
  assert.ok(smooth.every(({ roundAxis }) => roundAxis === 0));
});

test('서랍장과 책장처럼 네모난 짐은 바뀌지 않는다', () => {
  for (const [itemId, size] of [
    ['drawer-chest', [1600, 480, 780]],
    ['bookcase', [800, 280, 2020]],
    ['toy-organizer', [1050, 350, 900]],
  ]) {
    const parts = partsOf(itemId, size);
    assert.deepEqual(smoothParts(parts), parts, itemId);
  }
});

test('매끄럽게 바꿔도 짐의 바깥 크기는 1cm 안에서 같다', () => {
  for (const [itemId, size] of [
    ['bicycle', [1700, 600, 1000]],
    ['stroller', [900, 500, 1050]],
    ['exercise-bike', [1000, 500, 1300]],
    ['drying-rack', [1200, 550, 1000]],
  ]) {
    const before = extentOf(partsOf(itemId, size)).flat();
    const after = extentOf(smoothParts(partsOf(itemId, size))).flat();
    before.forEach((value, index) =>
      assert.ok(Math.abs(value - after[index]) < 0.01, `${itemId} ${index}`)
    );
  }
});
