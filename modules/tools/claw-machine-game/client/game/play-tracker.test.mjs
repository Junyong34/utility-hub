import assert from 'node:assert/strict';
import test from 'node:test';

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
  for (const round of [1, 2]) {
    tracker.coinsEmpty(round);
    tracker.coinsEmpty(round);
    tracker.refill(round);
    tracker.refill(round);
  }
  assert.deepEqual(events, [
    ['claw_coin_empty', { round: 1 }],
    ['claw_coin_refill', { round: 1 }],
    ['claw_coin_empty', { round: 2 }],
    ['claw_coin_refill', { round: 2 }],
  ]);
});

test('퀘스트는 펼친 것을 한 번, 채운 줄은 줄마다 세고 진열장 완성도 센다', () => {
  const { events, tracker } = collect();
  tracker.questOpen();
  tracker.questOpen();
  tracker.rewards([
    { kind: 'quest', row: 0, isBoardDone: false, coins: 8 },
    { kind: 'collection', name: '간식', coins: 5 },
    { kind: 'shelf', completions: 1, coins: 50 },
  ]);
  tracker.rewards([{ kind: 'quest', row: 0, isBoardDone: false, coins: 8 }]);
  assert.deepEqual(events, [
    ['claw_quest_open', {}],
    ['claw_quest_complete', { row: 1 }],
    ['claw_shelf_complete', { round: 1 }],
    ['claw_quest_complete', { row: 1 }],
  ]);
});
