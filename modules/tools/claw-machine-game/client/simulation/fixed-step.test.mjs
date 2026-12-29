import assert from 'node:assert/strict';
import test from 'node:test';

import { FixedStepper } from './fixed-step.ts';

function countSteps(framesPerSecond, seconds) {
  const stepper = new FixedStepper(1 / 60);
  let steps = 0;
  for (let frame = 0; frame < framesPerSecond * seconds; frame += 1) {
    steps += stepper.advance(1 / framesPerSecond);
  }
  return steps;
}

test('초당 화면 수가 달라도 물리는 1초에 60번 진행한다', () => {
  for (const framesPerSecond of [24, 30, 50, 60, 90, 120, 144]) {
    const steps = countSteps(framesPerSecond, 10);
    assert.ok(
      Math.abs(steps - 600) <= 1,
      `초당 ${framesPerSecond}장: ${steps}번`
    );
  }
});

test('다른 탭에 오래 다녀와도 밀린 시간을 몰아서 진행하지 않는다', () => {
  const stepper = new FixedStepper(1 / 60);

  assert.ok(stepper.advance(30) <= 5);
  assert.equal(stepper.advance(1 / 60), 1);
});
