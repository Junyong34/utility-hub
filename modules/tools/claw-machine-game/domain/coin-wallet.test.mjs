import assert from 'node:assert/strict';
import test from 'node:test';

import {
  affordableAmount,
  createWallet,
  insertCoins,
  receiveCoins,
  refundOnLeave,
  startLoadedPlay,
} from './coin-wallet.ts';

test('처음 받은 동전으로 열다섯 판까지만 시작할 수 있다', () => {
  let wallet = createWallet();
  let plays = 0;
  for (
    let next = insertCoins(wallet, 1);
    next !== null;
    next = insertCoins(wallet, 1)
  ) {
    wallet = next;
    plays += 1;
  }

  assert.deepEqual({ coins: wallet.coins, plays }, { coins: 0, plays: 15 });
});

test('동전 세 개를 넣으면 동전을 더 쓰지 않고 두 판을 이어서 한다', () => {
  const inserted = insertCoins(createWallet(4), 3);
  const second = startLoadedPlay(inserted);
  const third = startLoadedPlay(second);

  assert.deepEqual(third, createWallet(1));
  assert.equal(startLoadedPlay(third), null);
});

test('가진 것보다 많은 동전은 넣을 수 없어 넣을 수 있는 수로 낮춘다', () => {
  assert.equal(insertCoins(createWallet(4), 5), null);
  assert.deepEqual(
    [10, 4, 2].map(coins => affordableAmount(coins, 5)),
    [5, 3, 1]
  );
});

test('같은 보상은 두 번 받아도 한 번만 들어온다', () => {
  const reward = { id: 'mission-first-fox', coins: 4 };
  const once = receiveCoins(createWallet(2), reward);

  assert.equal(once.coins, 6);
  assert.deepEqual(receiveCoins(once, reward), once);
});

test('내리기 전에 나가면 동전을 돌려주고 내린 뒤에는 돌려주지 않는다', () => {
  const phases = ['READY', 'STARTING', 'AIMING', 'DESCENDING', 'RESULT'];

  assert.deepEqual(
    phases.map(phase => refundOnLeave(createWallet(5), phase, 'exit').coins),
    [5, 6, 6, 5, 5]
  );
});

test('오류로 결과를 못 보면 내린 뒤라도 동전을 돌려준다', () => {
  const phases = ['READY', 'AIMING', 'RETURNING', 'RESULT'];

  assert.deepEqual(
    phases.map(phase => refundOnLeave(createWallet(5), phase, 'failure').coins),
    [5, 6, 6, 5]
  );
});

test('여러 판을 넣고 나가면 안 한 판의 동전을 모두 돌려준다', () => {
  const wallet = insertCoins(createWallet(8), 3);

  assert.deepEqual(refundOnLeave(wallet, 'AIMING', 'exit'), createWallet(8));
  assert.deepEqual(
    refundOnLeave(wallet, 'DESCENDING', 'exit'),
    createWallet(7)
  );
});
