import assert from 'node:assert/strict';
import test from 'node:test';

import {
  STARTING_COINS,
  refillForTrial,
  refundOnLeave,
  spendCoin,
} from './coins.ts';

test('처음 받은 동전으로 열 판까지만 시작할 수 있다', () => {
  let coins = STARTING_COINS;
  let plays = 0;
  for (let next = spendCoin(coins); next !== null; next = spendCoin(coins)) {
    coins = next;
    plays += 1;
  }

  assert.deepEqual({ coins, plays }, { coins: 0, plays: 10 });
});

test('시험 중에는 동전을 다 썼을 때만 다시 채운다', () => {
  assert.deepEqual([0, 1, 9].map(refillForTrial), [10, 1, 9]);
});

test('내리기 전에 나가면 동전을 돌려주고 내린 뒤에는 돌려주지 않는다', () => {
  const phases = ['READY', 'STARTING', 'AIMING', 'DESCENDING', 'RESULT'];

  assert.deepEqual(
    phases.map(phase => refundOnLeave(5, phase, 'exit')),
    [5, 6, 6, 5, 5]
  );
});

test('오류로 결과를 못 보면 내린 뒤라도 동전을 돌려준다', () => {
  const phases = ['READY', 'AIMING', 'RETURNING', 'RESULT'];

  assert.deepEqual(
    phases.map(phase => refundOnLeave(5, phase, 'failure')),
    [5, 6, 6, 5]
  );
});
