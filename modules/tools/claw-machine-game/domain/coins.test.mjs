import assert from 'node:assert/strict';
import test from 'node:test';

import {
  STARTING_COINS,
  refillForTrial,
  refundOnLeave,
  affordableAmount,
  spendCoins,
} from './coins.ts';

test('처음 받은 동전으로 열 판까지만 시작할 수 있다', () => {
  let coins = STARTING_COINS;
  let plays = 0;
  for (
    let next = spendCoins(coins, 1);
    next !== null;
    next = spendCoins(coins, 1)
  ) {
    coins = next;
    plays += 1;
  }

  assert.deepEqual({ coins, plays }, { coins: 0, plays: 10 });
});

test('가진 것보다 많은 동전은 넣을 수 없어 넣을 수 있는 수로 낮춘다', () => {
  assert.equal(spendCoins(4, 5), null);
  assert.deepEqual(
    [10, 4, 2].map(coins => affordableAmount(coins, 5)),
    [5, 3, 1]
  );
});

test('여러 판을 넣고 나가면 안 한 판의 동전을 모두 돌려준다', () => {
  assert.equal(refundOnLeave(5, 'READY', 'exit', 3), 8);
  assert.equal(refundOnLeave(5, 'AIMING', 'exit', 2), 8);
  assert.equal(refundOnLeave(5, 'DESCENDING', 'exit', 2), 7);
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
