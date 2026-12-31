import assert from 'node:assert/strict';
import test from 'node:test';

import { planAfterSweep } from './after-sweep.ts';
import { MACHINES, MACHINE_IDS } from './machines.ts';

/** 대왕뽑기부터 기계를 하나씩 비우며 안내받은 순서 */
function visitAll() {
  const visited = ['large'];
  for (let sweep = 1; sweep <= MACHINE_IDS.length; sweep += 1)
    visited.push(planAfterSweep(visited.at(-1), 9, sweep).nextMachine);
  return visited;
}

test('기계를 비울 때마다 다음 기계로 넘어가 가게의 모든 기계를 한 번씩 돌고 돌아온다', () => {
  const visited = visitAll();

  assert.equal(visited.pop(), 'large');
  assert.deepEqual(visited.toSorted(), [...MACHINE_IDS].toSorted());
});

test('인형이 큰 기계부터 안내하고, 인형 크기가 같으면 가게에 놓인 순서를 따른다', () => {
  const visited = visitAll().slice(0, -1);

  for (const [index, id] of visited.slice(1).entries()) {
    const before = visited[index];
    const shrinks = MACHINES[before].dollScale - MACHINES[id].dollScale;
    const steps = MACHINE_IDS.indexOf(id) - MACHINE_IDS.indexOf(before);
    assert.ok(shrinks > 0 || (shrinks === 0 && steps > 0), `${before} → ${id}`);
  }
});
