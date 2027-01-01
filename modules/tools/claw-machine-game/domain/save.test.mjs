import assert from 'node:assert/strict';
import test from 'node:test';

import { createProgress, markQuestSeen, recordCatch } from './progress.ts';
import { readSave, writeSave } from './save.ts';
import { seededRandom } from './seeded-random.fixture.mjs';

/** 공룡 하나를 뽑고 퀘스트를 펼쳐 본 뒤 충전을 기다리는 상태 */
function played() {
  const progress = markQuestSeen(createProgress(seededRandom(5)));
  const { machine } = progress.board.rows[0][0];
  return {
    ...recordCatch(progress, machine, ['trex'], seededRandom(6)).progress,
    refill: { taken: 2, readyAt: 5_000 },
    completions: 1,
    paidCollections: ['snacks'],
  };
}

test('저장했다가 읽으면 동전, 충전, 퀘스트, 진열장이 그대로다', () => {
  const progress = played();
  assert.deepEqual(readSave(writeSave(progress), seededRandom(9)), progress);
});

test('저장한 것이 없거나 읽을 수 없으면 처음부터 시작한다', () => {
  for (const text of [null, '', '{', 'null', '[]', '3'])
    assert.deepEqual(
      readSave(text, seededRandom(9)),
      createProgress(seededRandom(9))
    );
});

test('망가진 항목만 처음 값으로 돌아가고 나머지는 남는다', () => {
  const progress = played();
  const fresh = createProgress(seededRandom(9));
  const read = changes =>
    readSave(
      JSON.stringify({ ...JSON.parse(writeSave(progress)), ...changes }),
      seededRandom(9)
    );

  assert.deepEqual(read({ coins: -3 }), { ...progress, wallet: fresh.wallet });
  assert.deepEqual(read({ board: { rows: [[], [], []] } }), {
    ...progress,
    board: fresh.board,
  });
  assert.deepEqual(read({ shelf: ['trex', 'no-such-doll', 4] }), progress);
  assert.deepEqual(read({ refill: 'soon', completions: 1.5 }), {
    ...progress,
    refill: { taken: 0, readyAt: null },
    completions: 0,
  });
});

test('같은 기계가 두 번 적힌 빙고판은 쓰지 않는다', () => {
  const saved = JSON.parse(writeSave(played()));
  saved.board.rows[1][0].machine = saved.board.rows[0][0].machine;
  assert.deepEqual(
    readSave(JSON.stringify(saved), seededRandom(9)).board,
    createProgress(seededRandom(9)).board
  );
});
