import assert from 'node:assert/strict';
import test from 'node:test';

import { MOVING_DATA } from '../../domain/data.ts';
import { describeTruckOptions, groupVehicles } from './truck-options.ts';

const result = (combinationId, status, unplaced = 0) => ({
  combinationId,
  status,
  loads: [],
  unplaced: Array.from({ length: unplaced }, (_, index) => ({
    unitId: `u${index}`,
    reason: 'not-placed',
  })),
  rejections: [],
  checksUsed: 0,
});
const plan = {
  recommendation: {
    kind: 'recommended',
    combinationId: '2-5t',
    confidence: 'confirmed',
    smallerCombinationsChecked: true,
    singleVehicleAlternativeId: null,
  },
  combinations: [
    result('1t', 'rejected'),
    result('1t-x2', 'not-fit', 3),
    result('2-5t', 'fit'),
    result('5t', 'search-limit'),
  ],
};
const describe = (pinnedId, current = plan) =>
  describeTruckOptions(MOVING_DATA.combinations, current, pinnedId);

test('한 대로 옮기는 차량과 여러 대 조합을 나누고 빠뜨리지 않는다', () => {
  const { singles, groups } = describe(null);
  assert.deepEqual(
    singles.map(({ label }) => label),
    ['1톤', '2.5톤', '5톤']
  );
  assert.equal(singles.length + groups.length, MOVING_DATA.combinations.length);
});

test('자동 추천을 쓰면 추천 차량은 표시만 하고 고른 상태로 두지 않는다', () => {
  const { auto, singles } = describe(null);
  assert.equal(auto.selected, true);
  assert.equal(auto.label, '2.5톤');
  assert.deepEqual(
    singles.map(({ selected, recommended }) => [selected, recommended]),
    [
      [false, false],
      [false, true],
      [false, false],
    ]
  );
});

test('추천과 같은 차량을 직접 골라도 자동 추천과 구분한다', () => {
  const { auto, singles } = describe('2-5t');
  assert.equal(auto.selected, false);
  assert.equal(singles[1].selected, true);
  assert.equal(singles[1].recommended, true);
});

test('여러 대 조합을 고르면 고른 조합을 알려준다', () => {
  const { auto, selectedGroup, singles } = describe('5t-1t');
  assert.equal(auto.selected, false);
  assert.equal(selectedGroup?.label, '5톤+1톤');
  assert.ok(singles.every(({ selected }) => !selected));
});

test('계산이 끝난 차량만 결과를 적고 끝내지 못한 계산은 부족하다고 쓰지 않는다', () => {
  const { singles, groups } = describe(null);
  assert.deepEqual(
    singles.map(({ status }) => status),
    ['안 맞음', '모두 배치', '미확인']
  );
  assert.equal(groups.find(({ id }) => id === '1t-x2')?.status, '3개 남음');
  assert.equal(groups.find(({ id }) => id === '5t-x2')?.status, null);
});

test('결과가 없으면 추천 차량과 결과를 비워 둔다', () => {
  const { auto, singles } = describe(null, null);
  assert.equal(auto.label, null);
  assert.ok(singles.every(option => !option.recommended && !option.status));
});

test('지금 계산에 없는 조합을 골라 둔 상태면 화면처럼 자동 추천을 선택으로 본다', () => {
  assert.equal(describe('5t-x3').auto.selected, true);
});

test('같은 차량은 대수로 묶는다', () => {
  assert.deepEqual(groupVehicles(['a', 'a', 'b', 'a']), [
    { vehicleId: 'a', count: 3 },
    { vehicleId: 'b', count: 1 },
  ]);
});
