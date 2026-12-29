import assert from 'node:assert/strict';
import test from 'node:test';

import { planAfterSweep } from './after-sweep.ts';

test('기계를 비울 때마다 다음 기계로 넘어가 세 대를 돌고 처음으로 돌아온다', () => {
  const visited = ['large'];
  for (let sweep = 1; sweep <= 3; sweep += 1)
    visited.push(planAfterSweep(visited.at(-1), 9, sweep).nextMachine);

  assert.deepEqual(visited, ['large', 'medium', 'small', 'large']);
});
