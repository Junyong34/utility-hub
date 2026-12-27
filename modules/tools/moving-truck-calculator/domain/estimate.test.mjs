import assert from 'node:assert/strict';
import test from 'node:test';

import { createPackedResult, estimateMovingTruck } from './estimate.ts';
import {
  FIXTURE_COMBINATION_A,
  FIXTURE_COMBINATION_AA,
  FIXTURE_COMBINATION_AB,
  FIXTURE_COMBINATION_B,
  FIXTURE_VEHICLE_A,
  FIXTURE_VEHICLE_B,
  T01_REQUEST,
  T01_RESULT,
  T13_REQUEST,
  T13_UNITS,
  TWO_VEHICLE_REQUEST,
  TWO_VEHICLE_RESULT,
} from './test-fixtures.ts';

function unit(id, overrides = {}) {
  return {
    id,
    rowId: id.split(':')[0],
    partId: null,
    itemId: null,
    label: '짐',
    packedSize: { widthMm: 1000, depthMm: 1000, heightMm: 1000 },
    padding: 'included',
    weight: { kind: 'known', grams: 150_000 },
    stacking: { kind: 'forbidden' },
    orientations: ['wdh', 'dwh'],
    requiresSpecialist: false,
    ...overrides,
  };
}

function units(count, overrides) {
  return Array.from({ length: count }, (_, index) =>
    unit(`row:${index}:0`, overrides)
  );
}

function request(requestUnits, overrides = {}, planOverrides = {}) {
  return {
    ...T01_REQUEST,
    plans: [
      {
        id: 'original',
        units: requestUnits,
        bundleWeightFloors: [],
        boxesUnknown: false,
        ...planOverrides,
      },
    ],
    ...overrides,
  };
}

function estimatePlan(...args) {
  return estimateMovingTruck(request(...args)).plans[0];
}

function combination(plan, id) {
  return plan.combinations.find(result => result.combinationId === id);
}

function withoutCheckCounts(result) {
  return JSON.parse(
    JSON.stringify(result, (key, value) =>
      key === 'checksUsed' ? undefined : value
    )
  );
}

test('T01 세 개는 B, 한 개를 빼면 A를 추천하고 원본 결과를 유지한다', () => {
  assert.deepEqual(
    withoutCheckCounts(estimateMovingTruck(T01_REQUEST)),
    withoutCheckCounts(T01_RESULT)
  );
});

test('두 대에도 다 들어가지 않으면 추천 없이 가장 나은 배치 예시를 남긴다', () => {
  assert.deepEqual(
    withoutCheckCounts(estimateMovingTruck(TWO_VEHICLE_REQUEST)),
    withoutCheckCounts(TWO_VEHICLE_RESULT)
  );
});

test('T02 중량이 한도와 같으면 A에 싣고 1g이라도 넘으면 B로 바뀐다', () => {
  const atLimit = units(2, { weight: { kind: 'known', grams: 250_000 } });
  const overLimit = [
    atLimit[0],
    { ...atLimit[1], weight: { kind: 'known', grams: 250_001 } },
  ];

  assert.equal(estimatePlan(atLimit).recommendation.combinationId, 'a');

  const over = estimatePlan(overLimit);
  assert.equal(over.recommendation.combinationId, 'b');
  assert.deepEqual(combination(over, 'a').rejections, [
    {
      kind: 'weight',
      actualGrams: 500_001,
      limitGrams: 500_000,
      causedByEstimate: false,
    },
  ]);
});

test('T03 무게를 모르는 짐이 있으면 공간 기준 후보로만 제안한다', () => {
  const plan = estimatePlan([
    unit('row:0:0'),
    unit('row:1:0', { weight: { kind: 'unknown' } }),
  ]);

  assert.deepEqual(
    [plan.recommendation.combinationId, plan.recommendation.confidence],
    ['a', 'space-only']
  );
  assert.deepEqual(plan.weight, {
    knownGrams: 150_000,
    estimatedGrams: 0,
    unknownCount: 1,
  });
  assert.deepEqual(plan.warnings, ['weight-unknown']);
});

test('T04 한 대에 안 들어가는 긴 짐은 같은 차를 두 대로 늘려도 실을 수 없다', () => {
  const plan = estimatePlan(
    [
      unit('row:0:0', {
        packedSize: { widthMm: 2001, depthMm: 500, heightMm: 500 },
        orientations: ['wdh'],
      }),
    ],
    { combinations: [FIXTURE_COMBINATION_AA, FIXTURE_COMBINATION_B] }
  );

  assert.deepEqual(combination(plan, 'a-a').rejections, [
    {
      kind: 'inner',
      unitId: 'row:0:0',
      side: 'length',
      actualMm: 2001,
      limitMm: 2000,
    },
  ]);
  assert.equal(plan.recommendation.combinationId, 'b');
});

test('T05 부피가 남아도 문보다 1mm 높은 짐은 문 높이 초과로 알린다', () => {
  const plan = estimatePlan([unit('row:0:0')], {
    vehicles: [
      { ...FIXTURE_VEHICLE_A, doorMm: { width: 1000, height: 999 } },
      FIXTURE_VEHICLE_B,
    ],
  });

  assert.deepEqual(combination(plan, 'a').rejections, [
    {
      kind: 'door',
      unitId: 'row:0:0',
      side: 'height',
      actualMm: 1000,
      limitMm: 999,
    },
  ]);
});

test('T06 분해한 두 부품은 1㎥로 계산하고 아는 부품 중량만 차에 더한다', () => {
  const half = { widthMm: 500, depthMm: 1000, heightMm: 1000 };
  const plan = estimatePlan(
    [
      unit('row:0:0', {
        partId: 'left',
        packedSize: half,
        weight: { kind: 'known', grams: 70_000 },
      }),
      unit('row:0:1', {
        partId: 'right',
        packedSize: half,
        weight: { kind: 'unknown' },
      }),
    ],
    {},
    {
      bundleWeightFloors: [{ unitIds: ['row:0:0', 'row:0:1'], grams: 150_000 }],
    }
  );

  const [load] = combination(plan, 'a').loads;
  assert.equal(plan.totalVolumeMm3, 1_000_000_000);
  assert.equal(load.placements.length, 2);
  assert.deepEqual(load.weight, {
    knownGrams: 70_000,
    estimatedGrams: 0,
    unknownCount: 1,
  });
  assert.equal(plan.weight.knownGrams, 150_000);
});

test('분해한 묶음의 총중량이 한도를 넘으면 부품 중량을 몰라도 차량을 제외한다', () => {
  const plan = estimatePlan(
    units(2, {
      packedSize: { widthMm: 500, depthMm: 500, heightMm: 500 },
      weight: { kind: 'unknown' },
    }),
    {},
    {
      bundleWeightFloors: [{ unitIds: ['row:0:0', 'row:1:0'], grams: 500_001 }],
    }
  );

  assert.equal(combination(plan, 'a').status, 'rejected');
  assert.equal(plan.recommendation.combinationId, 'b');
});

test('T07 적층을 금지하면 두 개가 남고 50kg을 허용하면 네 개를 모두 싣는다', () => {
  const flat = {
    packedSize: { widthMm: 1000, depthMm: 1000, heightMm: 500 },
    weight: { kind: 'known', grams: 50_000 },
  };
  const forbidden = combination(estimatePlan(units(4, flat)), 'a');
  const allowed = combination(
    estimatePlan(
      units(4, { ...flat, stacking: { kind: 'max-load', grams: 50_000 } })
    ),
    'a'
  );

  assert.equal(forbidden.status, 'not-fit');
  assert.equal(forbidden.unplaced.length, 2);
  assert.equal(allowed.status, 'fit');
});

test('T11 옮길 짐이 없으면 추천하지 않고 비어 있음을 알린다', () => {
  const plan = estimatePlan([]);

  assert.deepEqual(plan.recommendation, {
    kind: 'none',
    reason: 'empty',
    closestCombinationId: null,
  });
});

test('T12 탐색 한도에 닿으면 불가능이 아니라 미완료로 알리고 찾은 배치를 남긴다', () => {
  const plan = estimatePlan(units(3), { checkBudget: 1 });
  const result = combination(plan, 'b');

  assert.deepEqual(plan.recommendation, {
    kind: 'none',
    reason: 'incomplete',
    closestCombinationId: 'b',
  });
  assert.equal(result.status, 'search-limit');
  assert.equal(result.checksUsed, 1);
  assert.equal(result.loads[0].placements.length, 1);
  assert.equal(result.unplaced.length, 2);
});

test('작은 조합의 탐색이 끝나지 않으면 큰 조합이 성공해도 그 사실을 남긴다', () => {
  // 무게가 달라 두 정렬 순서가 다르다. A는 두 번 시도해야 하고 B는 첫 시도에 끝난다.
  const plan = estimatePlan(
    [10_000, 20_000, 30_000].map((grams, index) =>
      unit(`row:${index}:0`, {
        packedSize: { widthMm: 1000, depthMm: 1000, heightMm: 500 },
        weight: { kind: 'known', grams },
      })
    ),
    { checkBudget: 3 }
  );

  assert.equal(combination(plan, 'a').status, 'search-limit');
  assert.equal(plan.recommendation.combinationId, 'b');
  assert.equal(plan.recommendation.smallerCombinationsChecked, false);
});

test('T13 추정값으로 A를 추천하고 보수적인 조건에서는 B임을 함께 알린다', () => {
  const [plan] = estimateMovingTruck(T13_REQUEST).plans;

  assert.deepEqual(
    [plan.recommendation.combinationId, plan.recommendation.confidence],
    ['a', 'estimated']
  );
  assert.deepEqual(plan.weight, {
    knownGrams: 0,
    estimatedGrams: 150_000,
    unknownCount: 0,
  });
  assert.equal(plan.conservative.recommendation.combinationId, 'b');
  assert.equal(
    combination(plan.conservative, 'b').loads[0].weight.estimatedGrams,
    180_000
  );
  assert.deepEqual(plan.estimatedRowIds, ['box-1']);
  assert.deepEqual(plan.warnings, ['weight-estimated', 'stacking-estimated']);
});

test('T14 무게와 적층 금지를 직접 입력하면 추정 없이 B를 추천한다', () => {
  const plan = estimatePlan(
    T13_UNITS.map(box => ({
      ...box,
      weight: { kind: 'known', grams: 50_000 },
      stacking: { kind: 'forbidden' },
    }))
  );

  assert.deepEqual(
    [plan.recommendation.combinationId, plan.recommendation.confidence],
    ['b', 'confirmed']
  );
  assert.equal(plan.weight.knownGrams, 150_000);
  assert.equal(plan.conservative, null);
  assert.deepEqual(plan.estimatedRowIds, []);
});

test('T15 한 대에는 남는 다섯 개를 두 대에 나누고 무게를 차량별로 센다', () => {
  const plan = estimatePlan(units(5), {
    combinations: [
      FIXTURE_COMBINATION_A,
      FIXTURE_COMBINATION_B,
      FIXTURE_COMBINATION_AB,
    ],
  });

  assert.equal(plan.recommendation.combinationId, 'a-b');
  assert.deepEqual(
    combination(plan, 'a-b').loads.map(load => load.weight.knownGrams),
    [300_000, 450_000]
  );
});

test('두 대를 추천할 때 한 대로도 옮길 수 있으면 그 대안을 알린다', () => {
  const plan = estimatePlan(units(3), {
    combinations: [FIXTURE_COMBINATION_AA, FIXTURE_COMBINATION_B],
  });

  assert.deepEqual(
    [
      plan.recommendation.combinationId,
      plan.recommendation.singleVehicleAlternativeId,
    ],
    ['a-a', 'b']
  );
});

test('근거가 없어 빠진 차량의 조합은 제외하고 평가할 차량이 없으면 추천하지 않는다', () => {
  const missingA = estimatePlan(units(1), { vehicles: [FIXTURE_VEHICLE_B] });
  const missingAll = estimatePlan(units(1), { vehicles: [] });

  assert.deepEqual(combination(missingA, 'a').rejections, [
    { kind: 'missing-vehicle', vehicleId: 'fixture-a' },
  ]);
  assert.equal(missingA.recommendation.combinationId, 'b');
  assert.deepEqual(missingAll.recommendation, {
    kind: 'none',
    reason: 'no-vehicle',
    closestCombinationId: null,
  });
});

test('추정 중량 때문에 한도를 넘으면 확인된 초과와 구분한다', () => {
  const plan = estimatePlan(
    units(2, {
      weight: {
        kind: 'estimated',
        grams: 251_000,
        conservativeGrams: 260_000,
      },
    })
  );

  assert.equal(combination(plan, 'a').rejections[0].causedByEstimate, true);
});

test('잔짐 모름, 전문 운송, 확인하지 못한 포장은 공간 기준 후보로 제한한다', () => {
  const plans = [
    estimatePlan(units(1), {}, { boxesUnknown: true }),
    estimatePlan(units(1, { requiresSpecialist: true })),
    estimatePlan(units(1, { padding: 'missing' })),
  ];

  assert.deepEqual(
    plans.map(plan => [plan.recommendation.confidence, plan.warnings]),
    [
      ['space-only', ['boxes-unknown']],
      ['space-only', ['specialist-required']],
      ['space-only', ['padding-missing']],
    ]
  );
});

test('추정 적층의 중량 상한을 넘는 박스는 쌓지 않고 적층 기준 미확인으로 알린다', () => {
  const plan = estimatePlan(
    T13_UNITS.map(box => ({
      ...box,
      weight: { kind: 'known', grams: 60_001 },
    }))
  );

  assert.equal(plan.recommendation.combinationId, 'b');
  assert.deepEqual(plan.warnings, ['stacking-unknown']);
  assert.equal(plan.conservative, null);
});

test('요청을 바꾸지 않고 복사한 요청에도 복사할 수 있는 같은 결과를 돌려준다', () => {
  const before = structuredClone(TWO_VEHICLE_REQUEST);
  const first = estimateMovingTruck(TWO_VEHICLE_REQUEST);
  const second = estimateMovingTruck(structuredClone(TWO_VEHICLE_REQUEST));

  assert.deepEqual(TWO_VEHICLE_REQUEST, before);
  assert.deepEqual(first, second);
  assert.deepEqual(structuredClone(first), first);
});

test('T12 검증하지 못한 배치는 좌표를 버리고 짐 목록을 남긴다', () => {
  const [plan] = TWO_VEHICLE_RESULT.plans;
  const { loads, unplaced } = structuredClone(plan.combinations[2]);
  loads[0].placements[1].xMm = 0;
  const { units: requestUnits } = TWO_VEHICLE_REQUEST.plans[0];

  const result = createPackedResult(
    'a-b',
    requestUnits,
    [FIXTURE_VEHICLE_A, FIXTURE_VEHICLE_B],
    { loads, unplaced, checksUsed: 10, budgetExhausted: false }
  );

  assert.equal(result.status, 'error');
  assert.deepEqual(result.loads, []);
  assert.deepEqual(
    result.unplaced.map(({ unitId }) => unitId),
    requestUnits.map(({ id }) => id)
  );
});

test('추정한 자세로만 들어가는 짐은 추정 추천으로 알리고 보수적인 조건에서는 빼 본다', () => {
  // A의 문 높이는 1,000mm다. 기본 자세의 높이는 1,200mm라서 눕혀야 지난다.
  const lying = unit('case:0:0', {
    packedSize: { widthMm: 800, depthMm: 500, heightMm: 1200 },
    orientations: ['wdh', 'dwh', 'hwd'],
    estimatedOrientations: ['hwd'],
  });

  const plan = estimatePlan([lying]);

  assert.equal(plan.recommendation.confidence, 'estimated');
  assert.ok(plan.warnings.includes('orientation-estimated'));
  assert.deepEqual(plan.estimatedRowIds, ['case']);
  assert.equal(plan.conservative.recommendation.kind, 'none');
});

test('추정한 자세만 남긴 짐은 보수적인 조건에서도 그 자세로 싣는다', () => {
  const plan = estimatePlan([
    unit('case:0:0', {
      packedSize: { widthMm: 800, depthMm: 500, heightMm: 1200 },
      orientations: ['hwd'],
      estimatedOrientations: ['hwd'],
    }),
  ]);

  assert.deepEqual(plan.conservative.recommendation, plan.recommendation);
});

test('maxVehicles를 주면 기본 조합을 넘는 짐에 3대·4대 조합을 자동으로 확장해 추천한다', () => {
  // fixture-b는 3개(1㎥씩)만 들어간다.
  const threeTrucks = estimatePlan(units(7), {
    combinations: [FIXTURE_COMBINATION_A, FIXTURE_COMBINATION_B],
    maxVehicles: 10,
  });
  assert.equal(threeTrucks.recommendation.kind, 'recommended');
  assert.ok(threeTrucks.extraCombinations?.length > 0);
  const recommendedThree = threeTrucks.extraCombinations.find(
    c => c.id === threeTrucks.recommendation.combinationId
  );
  assert.equal(recommendedThree.vehicleIds.length, 3);

  // 10개(10㎥)는 4대(B 3대+A 1대 = 11㎥)까지 자동 확장한다.
  const fourTrucks = estimatePlan(units(10), {
    combinations: [FIXTURE_COMBINATION_A, FIXTURE_COMBINATION_B],
    maxVehicles: 10,
  });
  assert.equal(fourTrucks.recommendation.kind, 'recommended');
  const recommendedFour = fourTrucks.extraCombinations.find(
    c => c.id === fourTrucks.recommendation.combinationId
  );
  assert.equal(recommendedFour.vehicleIds.length, 4);
});

test('가장 큰 차량 한 대에도 안 들어가는 단일 짐이 있으면 대수를 늘리지 않는다', () => {
  const oversized = estimatePlan(
    [
      unit('huge:0:0', {
        packedSize: { widthMm: 5000, depthMm: 5000, heightMm: 5000 },
        orientations: ['wdh'],
      }),
    ],
    {
      combinations: [FIXTURE_COMBINATION_A, FIXTURE_COMBINATION_B],
      maxVehicles: 10,
    }
  );
  assert.equal(oversized.recommendation.kind, 'none');
  assert.equal(oversized.extraCombinations, undefined);
});

test('보수적인 조건에서 더 큰 동적 조합이 필요하면 extraCombinations에 함께 병합한다', () => {
  // 각 짐 1㎥, 추정 무게 150kg(보수 250kg). B 한도 1000kg -> 4개까지 B 1대, 5개부터 B 2대.
  const plan = estimatePlan(
    units(7, {
      weight: {
        kind: 'estimated',
        grams: 100_000,
        conservativeGrams: 350_000,
      },
    }),
    {
      combinations: [FIXTURE_COMBINATION_A, FIXTURE_COMBINATION_B],
      maxVehicles: 10,
    }
  );
  assert.equal(plan.recommendation.kind, 'recommended');
  assert.equal(plan.conservative.recommendation.kind, 'recommended');
  assert.notEqual(
    plan.conservative.recommendation.combinationId,
    plan.recommendation.combinationId
  );
  assert.ok(
    plan.extraCombinations.some(
      c => c.id === plan.conservative.recommendation.combinationId
    )
  );
});
