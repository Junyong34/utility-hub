import assert from 'node:assert/strict';
import test from 'node:test';

import { MOVING_DATA } from './data.ts';
import {
  findCombinationReason,
  findRecommendationReason,
} from './recommendation-reason.ts';

const { combinations, vehicles } = MOVING_DATA;
const FIT = {
  status: 'fit',
  loads: [],
  unplaced: [],
  rejections: [],
  checksUsed: 0,
};
const door = (unitId, actualMm, limitMm = 1900) => ({
  kind: 'door',
  unitId,
  side: 'height',
  actualMm,
  limitMm,
});
const VOLUME = { kind: 'volume', actualMm3: 20, limitMm3: 10 };

/** 추천한 조합과, 그보다 작은 조합의 결과만 정한 계산 결과. */
const planOf = (combinationId, results) => ({
  recommendation: { kind: 'recommended', combinationId },
  combinations: combinations.map(({ id }) => ({
    ...FIT,
    combinationId: id,
    ...results[id],
  })),
});
const reasonOf = plan => findRecommendationReason(plan, combinations, vehicles);

test('추천보다 작은 조합 중 가장 큰 조합의 사유를 고른다', () => {
  const found = reasonOf(
    planOf('5t', {
      '1t': { status: 'rejected', rejections: [VOLUME] },
      '2-5t': { status: 'not-fit', unplaced: [{}, {}, {}] },
      '2-5t-1t': { status: 'not-fit', unplaced: [{}] },
    })
  );
  assert.equal(found.combination.id, '2-5t-1t');
  assert.deepEqual(found.reason, { kind: 'leftover', count: 1 });
});

test('가장 작은 차량을 추천하면 이유를 만들지 않는다', () => {
  assert.equal(reasonOf(planOf('1t', {})), null);
});

test('추천이 없으면 이유를 만들지 않는다', () => {
  assert.equal(
    reasonOf({
      recommendation: {
        kind: 'none',
        reason: 'no-fit',
        closestCombinationId: null,
      },
      combinations: [],
    }),
    null
  );
});

test('부피와 크기가 함께 넘치면 가장 많이 넘친 짐의 크기를 먼저 고른다', () => {
  assert.deepEqual(
    findCombinationReason({
      ...FIT,
      status: 'rejected',
      rejections: [VOLUME, door('a', 1950), door('b', 2000), door('b', 1960)],
    }),
    {
      kind: 'oversize',
      rejection: door('b', 2000),
      unitIds: ['a', 'b'],
    }
  );
});

test('크기가 맞으면 부피나 무게 초과를 사유로 고른다', () => {
  assert.deepEqual(
    findCombinationReason({ ...FIT, status: 'rejected', rejections: [VOLUME] }),
    { kind: 'rejected', rejection: VOLUME }
  );
});

test('탐색을 끝내지 못한 조합은 남은 짐이 있어도 들어가지 않는다고 하지 않는다', () => {
  for (const status of ['search-limit', 'error'])
    assert.deepEqual(
      findCombinationReason({ ...FIT, status, unplaced: [{}] }),
      { kind: 'unchecked' }
    );
});
