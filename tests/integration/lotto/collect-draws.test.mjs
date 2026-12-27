import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { getLottoDrawDate } from '../../../modules/tools/lotto/domain/rounds.ts';
import { collectDraws } from '../../../scripts/lotto/collector.mjs';

/** 4회 추첨(2002-12-28 토) 다음 날 아침 */
const SUNDAY_AFTER_ROUND_4 = new Date('2002-12-29T07:37:00+09:00');
const SATURDAY_NIGHT_OF_ROUND_4 = new Date('2002-12-28T22:37:00+09:00');

const draw = round => ({
  round,
  numbers: [round, 11, 22, 33, 44, 45],
  bonus: 10,
  drawYear: getLottoDrawDate(round).slice(0, 4),
  source: '동행복권',
});
const prize = round => ({
  round,
  firstPrizeWinners: round,
  firstPrizeAmount: round * 1000,
});

function apiRow(round, overrides = {}) {
  const { numbers, bonus } = draw(round);
  return {
    ltEpsd: round,
    ...Object.fromEntries(
      numbers.map((number, index) => [`tm${index + 1}WnNo`, number])
    ),
    bnsWnNo: bonus,
    ltRflYmd: getLottoDrawDate(round).replaceAll('-', ''),
    rnk1WnNope: round,
    rnk1WnAmt: round * 1000,
    ...overrides,
  };
}

/** 요청한 회차와 앞뒤 회차를 함께 주는 동행복권 응답을 흉내 낸다. */
function createApi(rows) {
  return async url => {
    const round = Number(new URL(url).searchParams.get('srchLtEpsd'));
    const list = rows.some(row => row.ltEpsd === round)
      ? rows.filter(row => Math.abs(row.ltEpsd - round) <= 1)
      : [];
    return new Response(JSON.stringify({ data: { list } }));
  };
}

async function setup(t, { draws, prizes }) {
  const directory = await mkdtemp(path.join(tmpdir(), 'lotto-'));
  t.after(() => rm(directory, { recursive: true }));
  const drawsPath = path.join(directory, 'draws.json');
  const prizesPath = path.join(directory, 'prizes.json');
  await writeFile(drawsPath, JSON.stringify(draws));
  await writeFile(prizesPath, JSON.stringify(prizes));

  return {
    collect: options =>
      collectDraws({
        drawsPath,
        prizesPath,
        now: SUNDAY_AFTER_ROUND_4,
        delayMs: 0,
        log: () => {},
        ...options,
      }),
    read: async () => ({
      draws: JSON.parse(await readFile(drawsPath, 'utf8')),
      prizes: JSON.parse(await readFile(prizesPath, 'utf8')),
    }),
  };
}

test('missing_and_new_rounds_are_added_in_round_order', async t => {
  const { collect, read } = await setup(t, {
    draws: [draw(1), draw(3)],
    prizes: [prize(1)],
  });

  await collect({ fetch: createApi([1, 2, 3, 4].map(r => apiRow(r))) });

  assert.deepEqual(await read(), {
    draws: [1, 2, 3, 4].map(draw),
    prizes: [1, 2, 3, 4].map(prize),
  });
});

test('no_request_is_needed_when_every_round_is_stored', async t => {
  const stored = {
    draws: [1, 2, 3, 4].map(draw),
    prizes: [1, 2, 3, 4].map(prize),
  };
  const { collect, read } = await setup(t, stored);

  await collect({
    fetch: async () => {
      throw new Error('요청하면 안 된다');
    },
  });

  assert.deepEqual(await read(), stored);
});

test('unpublished_latest_round_is_left_for_the_next_run_on_draw_night', async t => {
  const stored = { draws: [1, 2].map(draw), prizes: [1, 2].map(prize) };
  const { collect, read } = await setup(t, stored);

  await collect({
    now: SATURDAY_NIGHT_OF_ROUND_4,
    fetch: createApi([1, 2, 3].map(r => apiRow(r))),
  });

  assert.deepEqual(await read(), {
    draws: [1, 2, 3].map(draw),
    prizes: [1, 2, 3].map(prize),
  });
});

const REJECTED_RESPONSES = {
  latest_round_is_still_missing_the_next_morning: [1, 2, 3].map(r => apiRow(r)),
  a_number_is_out_of_range: [apiRow(3), apiRow(4, { tm1WnNo: 46 })],
  a_number_is_repeated: [apiRow(3), apiRow(4, { tm1WnNo: 11 })],
  bonus_repeats_a_winning_number: [apiRow(3), apiRow(4, { bnsWnNo: 11 })],
  draw_date_does_not_match_the_round: [
    apiRow(3),
    apiRow(4, { ltRflYmd: '20030104' }),
  ],
  a_stored_round_comes_back_with_other_numbers: [
    apiRow(3, { tm1WnNo: 9 }),
    apiRow(4),
  ],
};

for (const [reason, rows] of Object.entries(REJECTED_RESPONSES)) {
  test(`files_stay_unchanged_when_${reason}`, async t => {
    const stored = { draws: [1, 2, 3].map(draw), prizes: [1, 2, 3].map(prize) };
    const { collect, read } = await setup(t, stored);

    await assert.rejects(collect({ fetch: createApi(rows) }));

    assert.deepEqual(await read(), stored);
  });
}
