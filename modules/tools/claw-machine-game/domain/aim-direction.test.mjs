import assert from 'node:assert/strict';
import test from 'node:test';

import { toMachineDirection } from './aim-direction.ts';

const round = ({ moveX, moveZ }) => [moveX, moveZ].map(v => Math.round(v) + 0);
const UP = { x: 0, y: 1 };
const RIGHT = { x: 1, y: 0 };

test('정면에서는 위로 밀면 안쪽, 오른쪽으로 밀면 오른쪽으로 간다', () => {
  assert.deepEqual(round(toMachineDirection(UP, 0)), [0, -1]);
  assert.deepEqual(round(toMachineDirection(RIGHT, 0)), [1, 0]);
});

test('오른쪽에서 보면 위로 밀 때 기계의 왼쪽으로 간다', () => {
  const angle = Math.PI / 2;

  assert.deepEqual(round(toMachineDirection(UP, angle)), [-1, 0]);
  assert.deepEqual(round(toMachineDirection(RIGHT, angle)), [0, -1]);
});

test('어느 각도에서 보든 민 세기는 그대로다', () => {
  for (let angle = -1.5; angle <= 1.5; angle += 0.25) {
    const { moveX, moveZ } = toMachineDirection({ x: 0.3, y: -0.4 }, angle);
    assert.ok(Math.abs(Math.hypot(moveX, moveZ) - 0.5) < 1e-9);
  }
});
