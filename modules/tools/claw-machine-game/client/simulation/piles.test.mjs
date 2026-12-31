import assert from 'node:assert/strict';
import test from 'node:test';

import { MACHINES } from '../../domain/machines.ts';
import { PILES } from './piles.ts';

test('고를 수 있는 인형 수마다 그 기계의 인형만 그 수만큼 쌓은 배치가 있다', () => {
  for (const { id, dollIds, dollCounts, defaultDollCount } of Object.values(
    MACHINES
  )) {
    assert.ok(dollCounts.includes(defaultDollCount), `${id} 처음 인형 수`);
    assert.deepEqual(Object.keys(PILES[id]).map(Number), dollCounts, id);
    for (const count of dollCounts) {
      assert.ok(PILES[id][count].length > 0, `${id} ${count}개`);
      for (const layout of PILES[id][count]) {
        assert.equal(layout.length, count, `${id} ${count}개`);
        assert.ok(
          layout.every(doll => dollIds.includes(doll.id)),
          `${id} ${count}개에 다른 기계의 인형이 있다`
        );
      }
    }
  }
});
