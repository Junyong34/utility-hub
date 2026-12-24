import assert from 'node:assert/strict';
import test from 'node:test';

import { packUnits } from './packing.ts';
import { isValidLayout } from './validate-layout.ts';

const VEHICLES = [
  {
    id: 'small',
    label: '작은 차',
    classRank: 1,
    innerMm: { length: 1800, width: 1200, height: 1300 },
    doorMm: { width: 1100, height: 1200 },
    payloadGrams: 300_000,
    sources: [],
  },
  {
    id: 'large',
    label: '큰 차',
    classRank: 2,
    innerMm: { length: 2600, width: 1500, height: 1500 },
    doorMm: { width: 1400, height: 1450 },
    payloadGrams: 500_000,
    sources: [],
  },
];

function createRandom(seed) {
  let state = seed;
  return max => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return Math.floor((state / 2 ** 32) * max);
  };
}

/** 크기·중량·방향·적층·수량이 다른 목록을 시드로 만든다. */
function createUnits(seed) {
  const random = createRandom(seed);
  const units = [];
  for (let row = 0; row < 3 + random(6); row += 1) {
    const orientations = [
      ['wdh'],
      ['wdh', 'dwh'],
      ['wdh', 'dwh', 'whd', 'hwd', 'dhw', 'hdw'],
    ][random(3)];
    const packedSize = {
      widthMm: 150 + random(900),
      depthMm: 150 + random(800),
      heightMm: 150 + random(700),
    };
    const weight = [
      { kind: 'known', grams: 1_000 + random(60_000) },
      {
        kind: 'estimated',
        grams: 1_000 + random(20_000),
        conservativeGrams: 30_000,
      },
      { kind: 'unknown' },
    ][random(3)];
    const stacking = [
      { kind: 'unknown' },
      { kind: 'forbidden' },
      { kind: 'max-load', grams: random(100_000) },
      {
        kind: 'estimated-layers',
        groupId: `box-${row}`,
        maxLayers: 1 + random(4),
        maxUnitWeightGrams: 15_000,
      },
    ][random(4)];
    for (let index = 0; index <= random(6); index += 1) {
      units.push({
        id: `row-${row}:${index}:0`,
        rowId: `row-${row}`,
        partId: null,
        itemId: null,
        label: '짐',
        packedSize,
        padding: 'included',
        weight,
        stacking,
        orientations,
        requiresSpecialist: false,
      });
    }
  }
  return units;
}

function forEachSeed(check) {
  for (let seed = 1; seed <= 250; seed += 1) {
    const units = createUnits(seed);
    for (const vehicles of [
      [VEHICLES[0]],
      VEHICLES,
      [VEHICLES[1], VEHICLES[1]],
    ]) {
      check(units, vehicles, `seed=${seed}, 차량 ${vehicles.length}대`);
    }
  }
}

test('무작위 목록에서도 모든 짐을 한 번씩 다루고 배치 조건을 지킨다', () => {
  forEachSeed((units, vehicles, label) => {
    const before = structuredClone(units);
    const layout = packUnits(units, vehicles, 20_000);

    assert.equal(isValidLayout(units, vehicles, layout), true, label);
    assert.deepEqual(units, before, label);
    assert.deepEqual(packUnits(units, vehicles, 20_000), layout, label);
  });
});

test('같은 짐의 반복 검사를 건너뛰어도 배치 결과는 같다', () => {
  let skippedChecks = 0;
  forEachSeed((units, vehicles, label) => {
    const grouped = packUnits(units, vehicles, Infinity);
    const plain = packUnits(units, vehicles, Infinity, {
      skipRepeatedFailures: false,
    });

    skippedChecks += plain.checksUsed - grouped.checksUsed;
    assert.deepEqual(
      { ...grouped, checksUsed: 0 },
      { ...plain, checksUsed: 0 },
      label
    );
  });
  assert.ok(skippedChecks > 0);
});

test('한도에서 멈춘 배치도 조건을 지키고 한도를 넘겨 검사하지 않는다', () => {
  forEachSeed((units, vehicles, label) => {
    const layout = packUnits(units, vehicles, 30);

    assert.ok(layout.checksUsed <= 30, label);
    assert.equal(isValidLayout(units, vehicles, layout), true, label);
  });
});
