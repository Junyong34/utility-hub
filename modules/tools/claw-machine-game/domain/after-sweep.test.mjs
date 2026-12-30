import assert from 'node:assert/strict';
import test from 'node:test';

import { planAfterSweep } from './after-sweep.ts';
import { MACHINE_IDS } from './machines.ts';

test('기계를 비울 때마다 다음 기계로 넘어가 가게의 모든 기계를 한 번씩 돌고 돌아온다', () => {
  const visited = ['large'];
  for (let sweep = 1; sweep <= MACHINE_IDS.length; sweep += 1)
    visited.push(planAfterSweep(visited.at(-1), 9, sweep).nextMachine);

  assert.equal(visited.pop(), 'large');
  assert.deepEqual(visited.toSorted(), [...MACHINE_IDS].toSorted());
});
