import assert from 'node:assert/strict';
import test from 'node:test';

import { PILES } from '../client/simulation/piles.ts';
import { DOLL_IDS } from './dolls.ts';
import { MACHINES } from './machines.ts';
import { COLLECTIONS, SHELF_VIEWS, countCollected } from './shop.ts';

test('글자 기계를 가득 채우면 모든 글자가 한 개씩 들어 있다', () => {
  for (const id of ['small-alphabet', 'medium-hangul']) {
    const { dollIds, defaultDollCount } = MACHINES[id];
    for (const layout of PILES[id][defaultDollCount])
      assert.deepEqual(
        layout.map(doll => doll.id).toSorted(),
        [...dollIds].toSorted()
      );
  }
});

test('진열장의 모든 인형은 어느 기계에선가 뽑을 수 있다', () => {
  const available = new Set(
    Object.values(MACHINES).flatMap(({ dollIds }) => dollIds)
  );
  assert.deepEqual([...available].toSorted(), [...DOLL_IDS].toSorted());
});

test('묶음별로 모은 수를 세고, 모든 인형이 한 묶음에만 속한다', () => {
  assert.deepEqual(
    COLLECTIONS.flatMap(({ dollIds }) => dollIds),
    DOLL_IDS
  );
  const collected = new Set(['trex', 'letter-a', 'letter-z', 'number-7']);
  assert.deepEqual(
    SHELF_VIEWS.map(
      view =>
        `${view.name} ${countCollected(view, collected)}/${view.dollIds.length}`
    ),
    [
      '전체 4/91',
      '공룡과 동물 1/8',
      '말랑콩 0/6',
      '간식 0/5',
      '탈것 0/10',
      '알파벳 2/26',
      '가나다 0/14',
      '블록 숫자 1/11',
      '곰돌이 숫자 0/11',
    ]
  );
});
