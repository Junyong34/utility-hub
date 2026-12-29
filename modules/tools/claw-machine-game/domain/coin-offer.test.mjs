import assert from 'node:assert/strict';
import test from 'node:test';

import { findCoinOffer } from './coin-offer.ts';
import { createWallet, insertCoins, receiveCoins } from './coin-wallet.ts';

test('동전도 넣어 둔 판도 없을 때만 동전을 추가할 수 있다', () => {
  assert.equal(findCoinOffer(createWallet(1)), null);
  assert.equal(findCoinOffer(insertCoins(createWallet(3), 3)), null);
  assert.equal(findCoinOffer(createWallet(0)).grant.coins, 5);
});

test('추가한 동전을 다시 다 쓰면 또 추가할 수 있고, 두 번 눌러도 한 번만 들어온다', () => {
  let wallet = createWallet(0);
  for (let round = 0; round < 2; round += 1) {
    const { grant } = findCoinOffer(wallet);
    wallet = receiveCoins(receiveCoins(wallet, grant), grant);
    assert.equal(wallet.coins, 5);
    wallet = { ...insertCoins(wallet, 5), playsLeft: 0 };
  }
});
