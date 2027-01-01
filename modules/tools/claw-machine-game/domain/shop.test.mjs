import assert from 'node:assert/strict';
import test from 'node:test';

import { PILES } from '../client/simulation/piles.ts';
import { DOLL_IDS } from './dolls.ts';
import { MACHINES } from './machines.ts';
import { COLLECTIONS, countCollections } from './shop.ts';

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
  assert.deepEqual(
    countCollections(
      new Set(['trex', 'letter-a', 'letter-z', 'hangul-ga', 'number-7'])
    ),
    [
      { name: '공룡과 동물', count: 1, total: 8 },
      { name: '말랑콩', count: 0, total: 6 },
      { name: '간식', count: 0, total: 5 },
      { name: '탈것', count: 0, total: 10 },
      { name: '알파벳', count: 2, total: 26 },
      { name: '가나다', count: 1, total: 14 },
      { name: '블록 숫자', count: 1, total: 11 },
      { name: '곰돌이 숫자', count: 0, total: 11 },
    ]
  );
});
