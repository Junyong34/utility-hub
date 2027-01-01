import assert from 'node:assert/strict';
import test from 'node:test';

import { createWallet } from './coin-wallet.ts';
import { DOLL_IDS, SNACKS } from './dolls.ts';
import { clearShelf, createProgress, recordCatch } from './progress.ts';
import { QUEST_ROWS } from './quest.ts';
import { seededRandom } from './seeded-random.fixture.mjs';

const start = () => ({
  ...createProgress(seededRandom(7)),
  wallet: createWallet(0),
});

/** 한 줄의 칸을 모두 채운다. 진열장 보상이 섞이지 않게 같은 인형만 뽑는다. */
function clearRow(progress, row) {
  const rewards = [];
  for (const { machine, goal } of progress.board.rows[row])
    for (let count = 0; count < goal; count += 1) {
      const next = recordCatch(progress, machine, ['trex'], seededRandom(8));
      progress = next.progress;
      rewards.push(...next.rewards);
    }
  return { progress, rewards };
}

test('한 줄을 채우면 동전이 한 번 들어오고, 세 줄을 다 채우면 새 빙고판을 받는다', () => {
  const first = clearRow(start(), 0);
  assert.equal(first.progress.wallet.coins, QUEST_ROWS[0].coins);
  const again = recordCatch(
    first.progress,
    first.progress.board.rows[0][0].machine,
    ['trex'],
    seededRandom(8)
  );
  assert.deepEqual(again.rewards, []);

  const last = clearRow(clearRow(first.progress, 1).progress, 2);
  assert.deepEqual(last.rewards, [
    { kind: 'quest', row: 2, isBoardDone: true, coins: QUEST_ROWS[2].coins },
  ]);
  assert.equal(last.progress.wallet.coins, 33);
  assert.deepEqual(
    last.progress.board.rows.flat().map(({ caught }) => caught),
    Array(9).fill(0)
  );
  assert.equal(last.progress.board.isSeen, false);
});

test('묶음을 처음 다 모으면 동전을 받고, 비우고 다시 모으면 또 받지 않는다', () => {
  const collect = progress =>
    SNACKS.reduce(
      ({ progress: before, rewards }, id) => {
        const next = recordCatch(
          { ...before, board: start().board },
          'large',
          [id],
          seededRandom(1)
        );
        return {
          progress: next.progress,
          rewards: [
            ...rewards,
            ...next.rewards.filter(({ kind }) => kind !== 'quest'),
          ],
        };
      },
      { progress, rewards: [] }
    );
  const first = collect(start());
  assert.deepEqual(first.rewards, [
    { kind: 'collection', name: '간식', coins: 5 },
  ]);
  assert.deepEqual(collect(clearShelf(first.progress)).rewards, []);
});

test('마지막 한 종을 뽑으면 50개를 받고, 비운 뒤 다시 채우면 또 받는다', () => {
  const paid = {
    ...start(),
    shelf: DOLL_IDS.slice(1),
    paidCollections: recordCatch(start(), 'medium', DOLL_IDS, seededRandom(1))
      .progress.paidCollections,
  };
  const isShelf = ({ kind }) => kind === 'shelf';
  const first = recordCatch(paid, 'medium', [DOLL_IDS[0]], seededRandom(1));
  assert.deepEqual(first.rewards.filter(isShelf), [
    { kind: 'shelf', completions: 1, coins: 50 },
  ]);
  assert.deepEqual(
    recordCatch(
      first.progress,
      'medium',
      [DOLL_IDS[0]],
      seededRandom(1)
    ).rewards.filter(isShelf),
    []
  );

  const cleared = clearShelf(first.progress);
  assert.deepEqual(
    { shelf: cleared.shelf, coins: cleared.wallet.coins },
    { shelf: [], coins: first.progress.wallet.coins }
  );
  assert.deepEqual(
    recordCatch(cleared, 'medium', DOLL_IDS, seededRandom(1)).rewards.filter(
      isShelf
    ),
    [{ kind: 'shelf', completions: 2, coins: 50 }]
  );
});
