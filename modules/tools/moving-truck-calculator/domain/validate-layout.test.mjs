import assert from 'node:assert/strict';
import test from 'node:test';

import {
  FIXTURE_VEHICLE_A,
  FIXTURE_VEHICLE_B,
  T13_UNITS,
  TWO_VEHICLE_RESULT,
  TWO_VEHICLE_UNITS,
} from './test-fixtures.ts';
import { isValidLayout } from './validate-layout.ts';

const VEHICLES = [FIXTURE_VEHICLE_A, FIXTURE_VEHICLE_B];
const { loads, unplaced } = TWO_VEHICLE_RESULT.plans[0].combinations[2];

function isValidAfter(change) {
  const layout = structuredClone({ loads, unplaced });
  change(layout);
  return isValidLayout(TWO_VEHICLE_UNITS, VEHICLES, layout);
}

/** 가상 박스를 A에 아래에서 위로 쌓은 배치. */
function stack(units, zPositions, extra = {}) {
  const placements = units.map((unit, index) => ({
    unitId: unit.id,
    xMm: 0,
    yMm: 0,
    zMm: zPositions[index],
    orientation: 'wdh',
    extentMm: {
      x: unit.packedSize.widthMm,
      y: unit.packedSize.depthMm,
      z: unit.packedSize.heightMm,
    },
    ...extra[index],
  }));
  const sum = kind =>
    units.reduce(
      (total, unit) =>
        total + (unit.weight.kind === kind ? unit.weight.grams : 0),
      0
    );
  return {
    loads: [
      {
        slot: 0,
        vehicleId: 'fixture-a',
        placements,
        usedVolumeMm3: placements.reduce(
          (total, { extentMm }) => total + extentMm.x * extentMm.y * extentMm.z,
          0
        ),
        weight: {
          knownGrams: sum('known'),
          estimatedGrams: sum('estimated'),
          unknownCount: units.filter(unit => unit.weight.kind === 'unknown')
            .length,
        },
      },
    ],
    unplaced: [],
  };
}

function boxes(count, overrides = {}) {
  return Array.from({ length: count }, (_, index) => ({
    ...T13_UNITS[0],
    id: `box:${index}:0`,
    packedSize: { widthMm: 1000, depthMm: 1000, heightMm: 300 },
    weight: { kind: 'known', grams: 20_000 },
    ...overrides,
  }));
}

const isValidStack = (units, zPositions, extra) =>
  isValidLayout(units, [FIXTURE_VEHICLE_A], stack(units, zPositions, extra));

test('올바른 두 대 배치를 받아들인다', () => {
  assert.equal(
    isValidAfter(() => {}),
    true
  );
});

test('짐이 빠지거나 두 번 들어간 배치를 거부한다', () => {
  assert.equal(
    isValidAfter(layout => layout.unplaced.pop()),
    false
  );
  assert.equal(
    isValidAfter(layout => layout.unplaced.push(layout.unplaced[0])),
    false
  );
});

test('겹침, 경계 초과, 소수 좌표를 거부한다', () => {
  for (const x of [899, 1101, 900.5, -1]) {
    assert.equal(
      isValidAfter(layout => {
        layout.loads[0].placements[1].xMm = x;
      }),
      false,
      `x=${x}`
    );
  }
});

test('허용하지 않은 방향과 방향에 맞지 않는 크기를 거부한다', () => {
  assert.equal(
    isValidAfter(layout => {
      layout.loads[1].placements[0].orientation = 'wdh';
    }),
    false
  );
  assert.equal(
    isValidAfter(layout => {
      layout.loads[1].placements[0].extentMm.z = 799;
    }),
    false
  );
});

test('문을 지날 수 없는 배치를 거부한다', () => {
  assert.equal(
    isValidLayout(
      TWO_VEHICLE_UNITS,
      [
        FIXTURE_VEHICLE_A,
        { ...FIXTURE_VEHICLE_B, doorMm: { width: 1000, height: 899 } },
      ],
      { loads, unplaced }
    ),
    false
  );
});

test('부피나 중량 합계가 다르거나 차량 한도를 넘으면 거부한다', () => {
  assert.equal(
    isValidAfter(layout => {
      layout.loads[0].usedVolumeMm3 -= 1;
    }),
    false
  );
  assert.equal(
    isValidAfter(layout => {
      layout.loads[0].weight.knownGrams -= 1;
    }),
    false
  );
  assert.equal(
    isValidLayout(
      TWO_VEHICLE_UNITS,
      [{ ...FIXTURE_VEHICLE_A, payloadGrams: 299_999 }, FIXTURE_VEHICLE_B],
      { loads, unplaced }
    ),
    false
  );
});

test('떠 있거나 받침 밖으로 나온 짐을 거부한다', () => {
  const units = boxes(2, { stacking: { kind: 'max-load', grams: 100_000 } });

  assert.equal(isValidStack(units, [0, 300]), true);
  assert.equal(isValidStack(units, [0, 301]), false);
  assert.equal(isValidStack(units, [0, 300], { 1: { xMm: 1 } }), false);
});

test('위에 쌓인 모든 짐의 무게를 가장 아래 받침까지 더한다', () => {
  const stacking = { kind: 'max-load', grams: 40_000 };

  assert.equal(isValidStack(boxes(3, { stacking }), [0, 300, 600]), true);
  assert.equal(
    isValidStack(
      boxes(3, { stacking: { kind: 'max-load', grams: 39_999 } }),
      [0, 300, 600]
    ),
    false
  );
});

test('올릴 짐의 무게를 모르거나 받침이 적층을 금지하면 거부한다', () => {
  const [base, top] = boxes(2, {
    stacking: { kind: 'max-load', grams: 40_000 },
  });

  assert.equal(
    isValidStack([base, { ...top, weight: { kind: 'unknown' } }], [0, 300]),
    false
  );
  for (const kind of ['unknown', 'forbidden']) {
    assert.equal(
      isValidStack([{ ...base, stacking: { kind } }, top], [0, 300]),
      false
    );
  }
});

test('추정 적층은 같은 규격, 단수, 중량 상한을 모두 지켜야 한다', () => {
  const units = boxes(3);
  const [base, top] = units;

  assert.equal(isValidStack([base, top], [0, 300]), true);
  assert.equal(isValidStack(units, [0, 300, 600]), false);
  assert.equal(
    isValidStack(
      [base, { ...top, stacking: { ...top.stacking, groupId: 'other' } }],
      [0, 300]
    ),
    false
  );
  assert.equal(
    isValidStack(
      [base, { ...top, weight: { kind: 'known', grams: 60_001 } }],
      [0, 300]
    ),
    false
  );
});
