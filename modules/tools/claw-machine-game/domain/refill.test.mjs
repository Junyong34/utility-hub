import assert from 'node:assert/strict';
import test from 'node:test';

import { createWallet, insertCoins } from './coin-wallet.ts';
import {
  NEW_REFILL,
  REFILL_WAIT_MS,
  advanceRefill,
  formatWait,
  takeFirstRefill,
} from './refill.ts';

const NOW = 1_000_000;
const broke = (taken, readyAt = null) => ({
  wallet: createWallet(0),
  refill: { taken, readyAt },
});

test('처음 떨어졌을 때는 기다리지 않고 세 개를 한 번만 받는다', () => {
  const first = takeFirstRefill(broke(0));

  assert.equal(first.wallet.coins, 3);
  assert.equal(takeFirstRefill(first), first);
  assert.equal(takeFirstRefill(broke(1)).wallet.coins, 0);
});

test('두 번째부터는 2분을 기다리면 세 개가 들어오고, 오래 비워도 세 개다', () => {
  const waiting = advanceRefill(broke(1), NOW);
  const almost = advanceRefill(waiting, NOW + REFILL_WAIT_MS - 1);
  const dayLater = advanceRefill(waiting, NOW + 24 * 60 * 60 * 1000);

  assert.equal(almost.wallet.coins, 0);
  assert.deepEqual(dayLater, {
    wallet: createWallet(3),
    refill: { taken: 2, readyAt: null },
  });
});

test('동전이나 넣어 둔 판이 남아 있으면 시간을 재지 않는다', () => {
  for (const wallet of [createWallet(1), insertCoins(createWallet(3), 3)]) {
    const purse = { wallet, refill: { taken: 1, readyAt: NOW - 1 } };
    assert.deepEqual(advanceRefill(purse, NOW), {
      wallet,
      refill: { taken: 1, readyAt: null },
    });
  }
});

test('기기 시계를 뒤로 돌려도 2분보다 오래 기다리지 않는다', () => {
  const waiting = broke(1, NOW + 10 * REFILL_WAIT_MS);

  assert.equal(
    advanceRefill(waiting, NOW).refill.readyAt,
    NOW + REFILL_WAIT_MS
  );
  assert.equal(formatWait(waiting.refill.readyAt, NOW), '2:00');
});

test('첫 충전을 받기 전에는 저절로 들어오지 않는다', () => {
  const purse = { wallet: createWallet(0), refill: NEW_REFILL };
  assert.equal(advanceRefill(purse, NOW), purse);
});

test('남은 시간은 초를 올려 적는다', () => {
  assert.deepEqual(
    [102_000, 101_001, 9_000, -5].map(left => formatWait(NOW + left, NOW)),
    ['1:42', '1:42', '0:09', '0:00']
  );
});
