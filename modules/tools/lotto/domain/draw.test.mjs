import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildStrategyWeights,
  drawDistinctGames,
  drawNumbers,
  drawStrategyNumbers,
  isEvenlySpread,
  rankNumbersByStrategy,
} from './draw.ts';

const STRATEGIES = [
  'high-frequency',
  'low-frequency',
  'undrawn',
  'balanced',
  'hot',
  'cold',
];
const ALL_NUMBERS = Array.from({ length: 45 }, (_, index) => index + 1);

/** 시드가 같으면 같은 순서를 돌려주는 난수(mulberry32) */
function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** 실제 추첨처럼 번호마다 나온 횟수와 쉰 기간이 다른 300회 기록 */
const ROUNDS = (() => {
  const random = seededRandom(2002);
  return Array.from({ length: 300 }, (_, index) => {
    const numbers = new Set();
    while (numbers.size < 6) numbers.add(Math.floor(random() * 45) + 1);
    return { round: index + 1, numbers: [...numbers] };
  });
})();

function drawMany(strategy, times) {
  const random = seededRandom(7);
  return Array.from({ length: times }, () =>
    drawStrategyNumbers(strategy, ROUNDS, random)
  );
}

function countDraws(games) {
  const counts = new Map(ALL_NUMBERS.map(number => [number, 0]));
  for (const number of games.flat()) counts.set(number, counts.get(number) + 1);
  return counts;
}

for (const strategy of STRATEGIES) {
  test(`${strategy}_always_draws_six_sorted_unique_numbers_in_range`, () => {
    for (const game of drawMany(strategy, 500)) {
      assert.equal(new Set(game).size, 6);
      assert.ok(game.every(number => ALL_NUMBERS.includes(number)));
      assert.deepEqual(
        game,
        [...game].sort((a, b) => a - b)
      );
    }
  });

  test(`${strategy}_gives_five_different_games_for_any_seed`, () => {
    for (let seed = 1; seed <= 100; seed += 1) {
      const random = seededRandom(seed);
      const games = drawDistinctGames(5, () =>
        drawStrategyNumbers(strategy, ROUNDS, random)
      );
      assert.equal(new Set(games.map(String)).size, 5);
    }
  });

  test(`${strategy}_can_draw_every_number`, () => {
    const counts = countDraws(drawMany(strategy, 3000));
    assert.deepEqual(
      ALL_NUMBERS.filter(number => counts.get(number) === 0),
      []
    );
  });
}

test('high_frequency_favors_the_most_drawn_number_and_low_frequency_the_least', () => {
  const [most] = rankNumbersByStrategy('high-frequency', ROUNDS, 1);
  const [least] = rankNumbersByStrategy('low-frequency', ROUNDS, 1);
  const high = countDraws(drawMany('high-frequency', 3000));
  const low = countDraws(drawMany('low-frequency', 3000));

  assert.ok(high.get(most) > high.get(least) * 2);
  assert.ok(low.get(least) > low.get(most) * 2);
});

test('strategies_rank_numbers_by_recent_and_total_draws', () => {
  const round = (id, numbers) => ({ round: id, numbers });
  // 1~6번은 40회 전부터 30번 나왔고, 7~12번은 최근 10회에만 나왔다.
  const rounds = Array.from({ length: 40 }, (_, index) =>
    round(index + 1, index < 30 ? [1, 2, 3, 4, 5, 6] : [7, 8, 9, 10, 11, 12])
  );

  assert.deepEqual(
    rankNumbersByStrategy('high-frequency', rounds, 6),
    [1, 2, 3, 4, 5, 6]
  );
  assert.deepEqual(
    rankNumbersByStrategy('hot', rounds, 6),
    [7, 8, 9, 10, 11, 12]
  );
  assert.deepEqual(rankNumbersByStrategy('undrawn', rounds, 3), [13, 14, 15]);
  assert.deepEqual(rankNumbersByStrategy('cold', rounds, 3), [13, 14, 15]);
});

test('balanced_draws_three_odd_numbers_and_covers_every_range', () => {
  for (const game of drawMany('balanced', 500)) {
    assert.equal(game.filter(number => number % 2 === 1).length, 3);
    assert.equal(
      new Set(game.map(number => Math.floor((number - 1) / 10))).size,
      5
    );
  }
});

test('evenly_spread_draws_never_return_a_lopsided_game', () => {
  const random = seededRandom(3);
  const weights = buildStrategyWeights('high-frequency', ROUNDS);
  for (let index = 0; index < 2000; index += 1) {
    assert.ok(isEvenlySpread(drawNumbers(weights, random, isEvenlySpread)));
  }
});

test('evenly_spread_rejects_odd_heavy_crowded_and_three_in_a_row_games', () => {
  assert.deepEqual(
    [
      [3, 12, 21, 28, 34, 41],
      [1, 13, 21, 29, 35, 40],
      [1, 2, 5, 8, 24, 35],
      [4, 11, 12, 13, 28, 40],
    ].map(isEvenlySpread),
    [true, false, false, false]
  );
});

test('a_repeated_game_is_drawn_again', () => {
  const queue = [
    [1, 2, 3, 4, 5, 6],
    [1, 2, 3, 4, 5, 6],
    [7, 8, 9, 10, 11, 12],
  ];
  assert.deepEqual(
    drawDistinctGames(2, () => queue.shift()),
    [
      [1, 2, 3, 4, 5, 6],
      [7, 8, 9, 10, 11, 12],
    ]
  );
});
