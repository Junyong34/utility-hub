import assert from 'node:assert/strict';
import test from 'node:test';

import { advancePhase, canAim, canPressDrop } from './play-state.ts';

const PHASES = [
  'READY',
  'STARTING',
  'AIMING',
  'DESCENDING',
  'GRABBING',
  'ASCENDING',
  'RETURNING',
  'DROPPING',
  'RESULT',
];

test('한 판은 동전을 넣어 시작하고 결과 뒤에는 다시 동전을 기다린다', () => {
  const events = [
    'COIN_INSERTED',
    'STARTED',
    'DROP_PRESSED',
    'TOUCHED',
    'CLOSED',
    'REACHED_TOP',
    'REACHED_CHUTE',
    'SETTLED',
    'NEXT_PLAY',
  ];
  const visited = ['READY'];
  for (const event of events) visited.push(advancePhase(visited.at(-1), event));

  assert.deepEqual(visited, [...PHASES, 'READY']);
});

test('내려가는 중에 다시 누르면 그 자리에서 오므린다', () => {
  assert.equal(advancePhase('DESCENDING', 'DROP_PRESSED'), 'GRABBING');
});

test('동전을 넣기 전과 인형을 옮기는 동안에는 버튼이 결과를 바꾸지 않는다', () => {
  const locked = PHASES.filter(phase => !canPressDrop(phase));

  assert.deepEqual(locked, ['READY', 'STARTING', ...PHASES.slice(4)]);
  for (const phase of locked) {
    assert.equal(advancePhase(phase, 'DROP_PRESSED'), phase);
  }
  assert.deepEqual(PHASES.filter(canAim), ['AIMING']);
});
