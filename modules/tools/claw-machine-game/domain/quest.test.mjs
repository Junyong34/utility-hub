import assert from 'node:assert/strict';
import test from 'node:test';

import { MACHINES } from './machines.ts';
import { QUEST_ROWS, countCatch, createQuestBoard } from './quest.ts';
import { seededRandom } from './seeded-random.fixture.mjs';

test('빙고판 만 개 모두 서로 다른 기계 아홉 대이고, 어려운 기계에는 하나만 시킨다', () => {
  const random = seededRandom(1);
  const seen = new Set();
  for (let count = 0; count < 10_000; count += 1) {
    const { rows } = createQuestBoard(random);
    const cells = rows.flat();
    assert.equal(new Set(cells.map(({ machine }) => machine)).size, 9);
    assert.deepEqual(
      rows.map(row => row.map(({ goal }) => goal).toSorted()),
      QUEST_ROWS.map(({ goals }) => [...goals])
    );
    for (const { machine, goal } of cells) {
      seen.add(machine);
      if (['large', 'large-dino'].includes(machine)) assert.equal(goal, 1);
    }
  }
  assert.deepEqual([...seen].toSorted(), Object.keys(MACHINES).toSorted());
});

test('한 번에 여러 개를 뽑아도 목표까지만 세고, 빙고판에 없는 기계는 세지 않는다', () => {
  const board = createQuestBoard(seededRandom(3));
  const [{ machine }] = board.rows[0];
  const cellsOf = ({ rows }) => rows.flat().map(({ caught }) => caught);

  assert.equal(countCatch(board, machine, 3).board.rows[0][0].caught, 1);
  const missing = Object.keys(MACHINES).find(id =>
    board.rows.flat().every(cell => cell.machine !== id)
  );
  assert.deepEqual(
    cellsOf(countCatch(board, missing, 1).board),
    cellsOf(board)
  );
});

test('지난 빙고판에 없던 기계는 다음 빙고판에 모두 나온다', () => {
  const random = seededRandom(5);
  let last = createQuestBoard(random);
  for (let count = 0; count < 1_000; count += 1) {
    const next = createQuestBoard(random, last);
    const idsOf = ({ rows }) => rows.flat().map(({ machine }) => machine);
    const skipped = Object.keys(MACHINES).filter(
      id => !idsOf(last).includes(id)
    );
    assert.deepEqual(
      skipped.filter(id => !idsOf(next).includes(id)),
      []
    );
    last = next;
  }
});
