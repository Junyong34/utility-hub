import assert from 'node:assert/strict';
import test from 'node:test';

import { advancePhase, canAim, canPressDrop } from './play-state.ts';

const PHASES = [
  'AIMING',
  'DESCENDING',
  'GRABBING',
  'ASCENDING',
  'RETURNING',
  'DROPPING',
  'RESULT',
];

test('한 판은 조준에서 결과까지 순서대로 진행하고 다시 조준으로 돌아온다', () => {
  const events = [
    'DROP_PRESSED',
    'TOUCHED',
    'CLOSED',
    'REACHED_TOP',
    'REACHED_CHUTE',
    'SETTLED',
    'NEXT_PLAY',
  ];
  const visited = ['AIMING'];
  for (const event of events) visited.push(advancePhase(visited.at(-1), event));

  assert.deepEqual(visited, [...PHASES, 'AIMING']);
});

test('내려가는 중에 다시 누르면 그 자리에서 오므린다', () => {
  assert.equal(advancePhase('DESCENDING', 'DROP_PRESSED'), 'GRABBING');
});

test('집게가 인형을 옮기는 동안에는 버튼이 결과를 바꾸지 않는다', () => {
  const locked = PHASES.filter(phase => !canPressDrop(phase));

  assert.deepEqual(locked, PHASES.slice(2));
  for (const phase of locked) {
    assert.equal(advancePhase(phase, 'DROP_PRESSED'), phase);
  }
  assert.deepEqual(PHASES.filter(canAim), ['AIMING']);
});
