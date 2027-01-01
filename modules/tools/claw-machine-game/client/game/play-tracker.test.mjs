import assert from 'node:assert/strict';
import test from 'node:test';

import { findCoinOffer } from '../../domain/coin-offer.ts';
import { createWallet, receiveCoins } from '../../domain/coin-wallet.ts';
import { createPlayTracker } from './play-tracker.ts';

/** 분석 도구로 나간 기록을 모은다. */
function collect() {
  const events = [];
  const tracker = createPlayTracker((name, params) =>
    Boolean(events.push([name, params]))
  );
  return { events, tracker };
}

test('게임 시작은 기계를 바꿔 여러 번 해도 처음 고른 기계로 한 번만 센다', () => {
  const { events, tracker } = collect();
  tracker.start('medium');
  tracker.start('large');
  assert.deepEqual(events, [['claw_game_start', { machine: 'medium' }]]);
});

test('동전이 떨어진 것과 채운 것을 몇 번째인지와 함께 세고, 두 번 눌러도 한 번만 센다', () => {
  const { events, tracker } = collect();
  let wallet = createWallet(0);
  for (let count = 0; count < 2; count += 1) {
    const offer = findCoinOffer(wallet);
    tracker.coinsEmpty(offer);
    tracker.coinsEmpty(offer);
    tracker.refill(offer);
    tracker.refill(offer);
    wallet = { ...receiveCoins(wallet, offer.grant), coins: 0 };
  }
  assert.deepEqual(events, [
    ['claw_coin_empty', { round: 1 }],
    ['claw_coin_refill', { round: 1 }],
    ['claw_coin_empty', { round: 2 }],
    ['claw_coin_refill', { round: 2 }],
  ]);
});
