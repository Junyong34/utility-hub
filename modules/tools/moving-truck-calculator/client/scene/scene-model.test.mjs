import assert from 'node:assert/strict';
import test from 'node:test';

import {
  T01_ORIGINAL_UNITS,
  T01_RESULT,
  TWO_VEHICLE_RESULT,
  TWO_VEHICLE_UNITS,
  FIXTURE_DATA,
} from '../../domain/test-fixtures.ts';
import { ITEMS } from '../../domain/items.ts';
import { ITEM_SHAPES, pickItemShape } from './item-shape.ts';
import {
  buildFloorModel,
  buildSceneModel,
  computeCameraFrame,
  fitDistance,
  getTruckPalette,
  groupInstances,
  toSceneBox,
} from './scene-model.ts';

const ORIENTATIONS = ['wdh', 'dwh', 'whd', 'hwd', 'dhw', 'hdw'];
const { vehicles } = FIXTURE_DATA;
const twoVehiclePlan = TWO_VEHICLE_RESULT.plans[0];

function twoVehicleModel(activeSlot, combinationId = 'a-b') {
  return buildSceneModel({
    units: TWO_VEHICLE_UNITS,
    vehicles,
    plan: twoVehiclePlan,
    combinationId,
    activeSlot,
  });
}

function edges(box) {
  return [0, 1, 2].map(axis => [
    box.center[axis] - box.size[axis] / 2,
    box.center[axis] + box.size[axis] / 2,
  ]);
}

function assertInside(inner, outer) {
  const outerEdges = edges(outer);
  edges(inner).forEach(([min, max], axis) => {
    assert.ok(min >= outerEdges[axis][0] - 1e-9, `축 ${axis} 최소`);
    assert.ok(max <= outerEdges[axis][1] + 1e-9, `축 ${axis} 최대`);
  });
}

test('mm 최소 모서리와 길이를 장면의 m 중심점과 크기로 바꾼다', () => {
  assert.deepEqual(
    toSceneBox({ x: 1000, y: 200, z: 300 }, { x: 1800, y: 900, z: 800 }),
    { center: [1.9, 0.7, -0.65], size: [1.8, 0.8, 0.9] }
  );
});

test('배치 결과의 좌표를 그대로 옮기고 미배치가 없으면 바깥이 비어 있다', () => {
  const model = buildSceneModel({
    units: T01_ORIGINAL_UNITS,
    vehicles,
    plan: T01_RESULT.plans[0],
    combinationId: 'b',
    activeSlot: 0,
  });

  assert.equal(model.kind, 'load');
  assert.equal(model.vehicle.id, 'fixture-b');
  assert.deepEqual(
    model.placed.map(({ unitId, box }) => ({ unitId, box })),
    [
      {
        unitId: 'row-1:0:0',
        box: { center: [0.5, 0.5, -0.5], size: [1, 1, 1] },
      },
      {
        unitId: 'row-1:1:0',
        box: { center: [1.5, 0.5, -0.5], size: [1, 1, 1] },
      },
      {
        unitId: 'row-2:0:0',
        box: { center: [2.5, 0.5, -0.5], size: [1, 1, 1] },
      },
    ]
  );
  assert.deepEqual(model.unplaced, []);
  assert.deepEqual(model.outside, []);
});

test('활성 차량을 바꾸면 그 순번의 짐만 보이고 미배치 번호는 유지된다', () => {
  const first = twoVehicleModel(0);
  const second = twoVehicleModel(1);

  assert.equal(first.vehicle.id, 'fixture-a');
  assert.deepEqual(
    first.placed.map(unit => unit.unitId),
    ['crate:1:0', 'crate:2:0']
  );
  assert.equal(second.vehicle.id, 'fixture-b');
  assert.deepEqual(
    second.placed.map(unit => unit.unitId),
    ['cabinet:0:0', 'crate:0:0']
  );
  assert.deepEqual(first.unplaced, second.unplaced);
  assert.deepEqual(first.unplaced, [
    {
      number: 1,
      unitId: 'crate:3:0',
      label: '가상 상자',
      reason: 'not-placed',
    },
  ]);
});

test('전체 보기는 2대와 3대 차량을 Z축으로 겹치지 않게 나란히 배치하고 지면을 맞춘다', () => {
  const twoAll = twoVehicleModel('all');
  assert.equal(twoAll.kind, 'load');
  assert.equal(twoAll.mode, 'all');
  assert.equal(twoAll.trucks.length, 2);
  assert.equal(twoAll.placed.length, 4);
  assert.equal(twoAll.outside.length, 1);
  assert.equal(twoAll.outside[0].unitId, 'crate:3:0');
  assert.equal(twoAll.trucks[0].truck.groundY, twoAll.trucks[1].truck.groundY);

  const [firstCargoZ, secondCargoZ] = twoAll.trucks.map(
    entry => edges(entry.truck.cargo)[2]
  );
  assert.ok(
    secondCargoZ[1] < firstCargoZ[0],
    '2번 차가 1번 차와 Z축에서 분리됨'
  );

  const threeLoads = [
    { ...twoVehiclePlan.combinations[2].loads[0], slot: 0 },
    { ...twoVehiclePlan.combinations[2].loads[1], slot: 1 },
    {
      ...twoVehiclePlan.combinations[2].loads[0],
      slot: 2,
      placements: [
        {
          ...twoVehiclePlan.combinations[2].loads[0].placements[0],
          unitId: 'crate:3:0',
        },
      ],
    },
  ];
  const threePlan = {
    ...twoVehiclePlan,
    combinations: [
      {
        ...twoVehiclePlan.combinations[2],
        combinationId: 'a-b-a',
        loads: threeLoads,
        unplaced: [],
      },
    ],
  };
  const threeAll = buildSceneModel({
    units: TWO_VEHICLE_UNITS,
    vehicles,
    plan: threePlan,
    combinationId: 'a-b-a',
    activeSlot: 'all',
  });
  assert.equal(threeAll.kind, 'load');
  assert.equal(threeAll.mode, 'all');
  assert.equal(threeAll.trucks.length, 3);
  assert.deepEqual(
    threeAll.trucks.map(entry => entry.slot),
    [0, 1, 2]
  );
  assert.equal(threeAll.outside.length, 0);
  const sharedGround = threeAll.trucks[0].truck.groundY;
  for (const entry of threeAll.trucks) {
    assert.ok(Math.abs(entry.truck.groundY - sharedGround) < 1e-9);
    assertInside(entry.truck.cargo, threeAll.bounds);
    assertInside(entry.truck.cab, threeAll.bounds);
  }
  const zRanges = threeAll.trucks.map(entry => edges(entry.truck.cargo)[2]);
  assert.ok(zRanges[1][1] < zRanges[0][0]);
  assert.ok(zRanges[2][1] < zRanges[1][0]);

  const thirdOnly = buildSceneModel({
    units: TWO_VEHICLE_UNITS,
    vehicles,
    plan: threePlan,
    combinationId: 'a-b-a',
    activeSlot: 2,
  });
  assert.equal(thirdOnly.kind, 'load');
  assert.equal(thirdOnly.mode, 'single');
  assert.equal(thirdOnly.slot, 2);
  assert.deepEqual(
    thirdOnly.placed.map(unit => unit.unitId),
    ['crate:3:0']
  );
});

test('6대 전체 보기는 4대씩 행을 나눠 트럭이 서로 겹치지 않고 모두 bounds 안에 들어온다', () => {
  const sixLoads = Array.from({ length: 6 }, (_, slot) => ({
    ...twoVehiclePlan.combinations[2].loads[slot % 2],
    slot,
    placements: [],
  }));
  const sixPlan = {
    ...twoVehiclePlan,
    combinations: [
      {
        ...twoVehiclePlan.combinations[2],
        combinationId: 'six',
        loads: sixLoads,
        unplaced: [],
      },
    ],
  };
  const sixAll = buildSceneModel({
    units: TWO_VEHICLE_UNITS,
    vehicles,
    plan: sixPlan,
    combinationId: 'six',
    activeSlot: 'all',
  });
  assert.equal(sixAll.kind, 'load');
  assert.equal(sixAll.mode, 'all');
  assert.equal(sixAll.trucks.length, 6);

  const cargoEdges = sixAll.trucks.map(entry => edges(entry.truck.cargo));
  for (let i = 0; i < sixAll.trucks.length; i += 1) {
    assertInside(sixAll.trucks[i].truck.cargo, sixAll.bounds);
    assertInside(sixAll.trucks[i].truck.cab, sixAll.bounds);
    for (let j = i + 1; j < sixAll.trucks.length; j += 1) {
      const a = cargoEdges[i];
      const b = cargoEdges[j];
      const separated =
        a[0][1] <= b[0][0] ||
        b[0][1] <= a[0][0] ||
        a[2][1] <= b[2][0] ||
        b[2][1] <= a[2][0];
      assert.ok(separated, `트럭 ${i}와 ${j}가 겹침`);
    }
  }
  // 2행(4, 5번)의 운전석은 1행(0..3번)의 뒤쪽에 놓인다.
  assert.ok(
    edges(sixAll.trucks[4].truck.cab)[0][0] >
      edges(sixAll.trucks[0].truck.cargo)[0][1]
  );
});

test('트럭 타입별 팔레트는 1톤·2.5톤·5톤이 서로 다르고 미등록 차량은 기본값을 쓴다', () => {
  const fallback = {
    cab: '#111111',
    wall: '#222222',
    floor: '#333333',
    chassis: '#444444',
  };
  const ids = ['box-truck-1t', 'box-truck-2-5t', 'box-truck-5t'];

  for (const dark of [false, true]) {
    const palettes = ids.map(id => getTruckPalette(id, dark, fallback));
    assert.equal(new Set(palettes.map(p => p.cab)).size, 3);
    assert.equal(new Set(palettes.map(p => p.wall)).size, 3);
    assert.equal(new Set(palettes.map(p => p.floor)).size, 3);
    assert.deepEqual(
      getTruckPalette('unknown-truck', dark, fallback),
      fallback
    );
  }
});

test('눕힌 짐은 회전한 외경을 쓰고 눕힌 자세로 표시된다', () => {
  const cabinet = twoVehicleModel(1).placed[0];

  assert.deepEqual(cabinet.box, {
    center: [0.9, 0.4, -0.45],
    size: [1.8, 0.8, 0.9],
  });
  assert.equal(cabinet.lying, true);
});

test('눕힌 수납장은 서랍이 있는 앞면이 위를 향한다', () => {
  const { box, parts } = twoVehicleModel(1).placed[0];
  const fronts = parts.filter(part => part.tone === 'light');

  assert.ok(fronts.length > 0);
  for (const front of fronts) {
    assert.ok(front.box.center[1] > box.center[1] + box.size[1] * 0.4);
  }
});

test('배치하지 못한 짐은 적재함 뒤쪽 바깥에만 놓인다', () => {
  const model = twoVehicleModel(0);

  assert.deepEqual(
    model.outside.map(unit => unit.unitId),
    ['crate:3:0']
  );
  for (const unit of model.outside) {
    assert.ok(edges(unit.box)[0][0] > model.vehicle.innerMm.length / 1000);
  }
});

test('탈락했거나 결과가 없으면 짐에 장면 위치를 주지 않는다', () => {
  const rejected = twoVehicleModel(0, 'a');
  assert.equal(rejected.kind, 'empty');
  assert.equal(rejected.reason, 'rejected');
  assert.equal(rejected.unplaced.length, 5);
  assert.ok(rejected.unplaced.every(unit => !('box' in unit)));

  assert.equal(twoVehicleModel(0, '없는 조합').reason, 'no-result');
  assert.equal(twoVehicleModel(7).reason, 'no-result');

  const errorPlan = {
    ...twoVehiclePlan,
    combinations: twoVehiclePlan.combinations.map(result => ({
      ...result,
      status: 'error',
    })),
  };
  const failed = buildSceneModel({
    units: TWO_VEHICLE_UNITS,
    vehicles,
    plan: errorPlan,
    combinationId: 'a-b',
    activeSlot: 0,
  });
  assert.equal(failed.kind, 'empty');
  assert.equal(failed.reason, 'error');
});

test('배치를 시작했어도 배치 전 검사에서 탈락한 짐은 바깥에 그리지 않는다', () => {
  const plan = {
    ...twoVehiclePlan,
    combinations: twoVehiclePlan.combinations.map(result => ({
      ...result,
      unplaced: [{ unitId: 'crate:3:0', reason: 'rejected' }],
    })),
  };
  const model = buildSceneModel({
    units: TWO_VEHICLE_UNITS,
    vehicles,
    plan,
    combinationId: 'a-b',
    activeSlot: 0,
  });

  assert.deepEqual(model.outside, []);
  assert.equal(model.unplaced[0].reason, 'rejected');
});

test('모든 품목 모양은 어떤 방향에서도 포장 경계 안에 있다', () => {
  const extentMm = { x: 2100, y: 1300, z: 700 };
  const box = toSceneBox({ x: 100, y: 50, z: 900 }, extentMm);

  for (const shape of Object.keys(ITEM_SHAPES)) {
    for (const orientation of ORIENTATIONS) {
      const plan = {
        ...twoVehiclePlan,
        combinations: [
          {
            combinationId: 'shape',
            status: 'fit',
            loads: [
              {
                ...twoVehiclePlan.combinations[2].loads[1],
                placements: [
                  {
                    unitId: 'shape:0:0',
                    xMm: 100,
                    yMm: 50,
                    zMm: 900,
                    orientation,
                    extentMm,
                  },
                ],
              },
            ],
            unplaced: [],
            rejections: [],
            checksUsed: 0,
          },
        ],
      };
      const model = buildSceneModel({
        units: [{ ...TWO_VEHICLE_UNITS[0], id: 'shape:0:0' }],
        vehicles,
        plan,
        combinationId: 'shape',
        activeSlot: 1,
        pickShape: () => shape,
      });
      assert.ok(model.placed[0].parts.length > 0);
      for (const part of model.placed[0].parts) assertInside(part.box, box);
    }
  }
});

/** 한 짐을 주어진 방향으로 놓은 장면 짐. size는 품목 기준 가로·깊이·높이(mm)다. */
function placeShape(shape, [w, d, h], orientation = 'wdh') {
  const byAxis = { w, d, h };
  const [x, y, z] = [...orientation].map(axis => byAxis[axis]);
  const [, , combination] = twoVehiclePlan.combinations;
  const load = combination.loads[1];
  const plan = {
    ...twoVehiclePlan,
    combinations: [
      {
        ...combination,
        unplaced: [],
        loads: [
          {
            ...load,
            placements: [
              {
                unitId: 'shape:0:0',
                xMm: 0,
                yMm: 0,
                zMm: 0,
                orientation,
                extentMm: { x, y, z },
              },
            ],
          },
        ],
      },
    ],
  };
  return buildSceneModel({
    units: [{ ...TWO_VEHICLE_UNITS[0], id: 'shape:0:0' }],
    vehicles,
    plan,
    combinationId: combination.combinationId,
    activeSlot: load.slot,
    pickShape: () => shape,
  }).placed[0];
}

/** 부품 크기를 놓인 방향과 상관없이 mm로 비교한다. */
function partSizesMm(unit, tone) {
  return unit.parts
    .filter(part => part.tone === tone)
    .map(({ box }) =>
      box.size.map(value => Math.round(value * 1000)).sort((a, b) => a - b)
    );
}

test('식탁은 크기와 놓인 방향이 달라도 다리 굵기와 상판 두께가 같다', () => {
  for (const orientation of ORIENTATIONS) {
    for (const [width, depth] of [
      [1200, 750],
      [2000, 900],
    ]) {
      const unit = placeShape('table', [width, depth, 740], orientation);
      assert.deepEqual(
        partSizesMm(unit, 'dark'),
        Array.from({ length: 4 }, () => [60, 60, 700])
      );
      assert.deepEqual(partSizesMm(unit, 'main'), [[40, depth, width]]);
    }
  }
});

test('작은 테이블은 다리와 상판이 얇아져 다리 사이가 비어 보인다', () => {
  const unit = placeShape('table', [150, 120, 150]);

  assert.deepEqual(
    partSizesMm(unit, 'dark'),
    Array.from({ length: 4 }, () => [40, 50, 110])
  );
});

test('분해한 상판처럼 납작한 테이블은 다리 없는 상자 하나로 보인다', () => {
  const unit = placeShape('table', [1400, 800, 120]);

  assert.equal(unit.parts.length, 1);
  assert.deepEqual(unit.parts[0].box, unit.box);
  assert.equal(placeShape('table', [1400, 800, 121]).parts.length, 5);
});

test('아주 작거나 납작하거나 긴 식탁도 모든 방향에서 포장 경계 안에 있다', () => {
  for (const size of [
    [1, 1, 1],
    [30, 2000, 500],
    [2400, 40, 740],
    [100, 100, 121],
    [1800, 900, 20],
    [5000, 3000, 3000],
  ]) {
    for (const orientation of ORIENTATIONS) {
      const { box, parts } = placeShape('table', size, orientation);
      for (const part of parts) {
        assertInside(part.box, box);
        assert.ok(part.box.size.every(value => value > 0));
      }
    }
  }
});

const LENGTHWISE = ['bicycle', 'exerciseBike', 'treadmill', 'stroller'];

test('모든 품목 모양은 크기가 극단적이어도 경계 안에 있고 좌우 대칭이다', () => {
  const round = value => Math.round(value * 1e9) / 1e9;
  for (const shape of Object.keys(ITEM_SHAPES)) {
    for (const size of [
      [1, 1, 1],
      [150, 150, 150],
      [2400, 900, 40],
      [60, 1500, 1800],
      [1800, 60, 900],
      [5000, 3000, 3000],
    ]) {
      for (const orientation of ORIENTATIONS) {
        const { box, parts } = placeShape(shape, size, orientation);
        for (const part of parts) {
          assertInside(part.box, box);
          assert.ok(
            part.box.size.every(value => value > 0),
            `${shape} ${size}`
          );
        }
      }
      const { box, parts } = placeShape(shape, size);
      // 긴 쪽을 앞뒤로 삼는 짐은 가로로 길면 깊이 방향이 좌우다.
      const side = LENGTHWISE.includes(shape) && size[0] > size[1] ? 2 : 0;
      const describe = ({ tone, box: { center, size: partSize } }, sign) =>
        [
          tone,
          ...center.map((value, axis) =>
            round((axis === side ? sign : 1) * (value - box.center[axis]))
          ),
          ...partSize.map(round),
        ].join();
      assert.deepEqual(
        parts.map(part => describe(part, 1)).sort(),
        parts.map(part => describe(part, -1)).sort(),
        `${shape} ${size}`
      );
    }
  }
});

test('색이 다른 두 부품은 같은 바깥 면에서 겹치지 않는다', () => {
  const EPSILON = 1e-6;
  const clashes = [];
  for (const shape of Object.keys(ITEM_SHAPES)) {
    for (const size of [
      [600, 600, 850],
      [900, 700, 1800],
      [1800, 450, 750],
    ]) {
      const { parts } = placeShape(shape, size);
      const faces = parts.flatMap(({ tone, box: { center, size: s } }) =>
        [0, 1, 2].flatMap(axis =>
          [-1, 1].map(side => ({
            tone,
            key: `${axis}${side}`,
            at: center[axis] + (side * s[axis]) / 2,
            spans: [0, 1, 2]
              .filter(other => other !== axis)
              .map(o => [center[o] - s[o] / 2, center[o] + s[o] / 2]),
          }))
        )
      );
      const clash = faces.some((a, index) =>
        faces
          .slice(index + 1)
          .some(
            b =>
              a.tone !== b.tone &&
              a.key === b.key &&
              Math.abs(a.at - b.at) < EPSILON &&
              a.spans.every(
                ([from, to], i) =>
                  Math.min(to, b.spans[i][1]) - Math.max(from, b.spans[i][0]) >
                  EPSILON
              )
          )
      );
      if (clash) clashes.push(`${shape} ${size}`);
    }
  }
  assert.deepEqual(clashes, []);
});

test('소파는 폭이 넓어지면 쿠션이 한 자리씩 최대 네 자리까지 늘고 팔걸이 굵기는 같다', () => {
  const seatsOf = width =>
    partSizesMm(placeShape('sofa', [width, 950, 830]), 'light').length / 2;
  assert.deepEqual([800, 1700, 2280, 3180, 5000].map(seatsOf), [1, 2, 3, 4, 4]);

  for (const width of [1700, 3180]) {
    const thicknesses = partSizesMm(
      placeShape('sofa', [width, 950, 830]),
      'main'
    ).map(([smallest]) => smallest);
    assert.equal(thicknesses.filter(value => value === 180).length, 2);
    assert.equal(thicknesses.filter(value => value === 200).length, 1);
  }
});

test('의자는 커져도 다리 굵기가 같고 유아의자 다리는 더 가늘다', () => {
  const legsOf = (shape, size) =>
    partSizesMm(placeShape(shape, size), 'dark').map(([a, b]) => [a, b]);
  const four = leg => Array.from({ length: 4 }, () => [leg, leg]);

  assert.deepEqual(legsOf('chair', [460, 510, 800]), four(40));
  assert.deepEqual(legsOf('chair', [700, 700, 1100]), four(40));
  assert.deepEqual(legsOf('kidsChair', [350, 350, 600]), four(35));
});

test('침대 프레임은 크기가 달라도 머리판 두께가 같고 머리판이 규격 높이까지 올라간다', () => {
  for (const size of [
    [1660, 2090, 1000],
    [1540, 2060, 850],
  ]) {
    const { box, parts } = placeShape('bed', size);
    const headboard = parts.filter(
      part => Math.abs(edges(part.box)[1][1] - edges(box)[1][1]) < 1e-9
    );
    assert.equal(headboard.length, 1);
    assert.equal(Math.round(headboard[0].box.size[2] * 1000), 60);
  }
});

test('매트리스 옆 띠는 두께가 달라도 가운데를 두른다', () => {
  for (const height of [200, 370]) {
    const { box, parts } = placeShape('mattress', [1500, 2000, height]);
    const band = parts.filter(part => part.tone === 'main');
    assert.equal(band.length, 1);
    assert.ok(Math.abs(band[0].box.center[1] - box.center[1]) < 1e-9);
  }
});

test('아기침대는 커져도 난간 살 간격이 약 100mm다', () => {
  for (const width of [700, 1200, 1400]) {
    const { box, parts } = placeShape('crib', [width, 650, 900]);
    const front = edges(box)[2][1];
    const slats = parts
      .filter(
        part => part.tone === 'light' && front - part.box.center[2] < 0.05
      )
      .map(part => part.box.center[0])
      .sort((x, y) => x - y);
    assert.ok(slats.length > 1);
    slats.slice(1).forEach((x, index) => {
      const gap = (x - slats[index]) * 1000;
      assert.ok(gap > 80 && gap < 120, `간격 ${gap}`);
    });
  }
});

test('놀이매트는 긴 쪽 약 600mm마다 접는 칸이 하나씩 는다', () => {
  const panelsOf = size =>
    partSizesMm(placeShape('playMat', size), 'light').length;
  assert.deepEqual(
    [
      [600, 600, 40],
      [1200, 1000, 40],
      [2400, 1400, 40],
      [1400, 2400, 40],
    ].map(panelsOf),
    [1, 2, 4, 4]
  );
});

const countTone = (shape, size, tone) =>
  placeShape(shape, size).parts.filter(part => part.tone === tone).length;

test('장롱은 폭이 넓어지면 문짝이 늘어 실제 규격의 문 수와 맞는다', () => {
  assert.deepEqual(
    [450, 980, 1170, 1960, 2940, 3000, 3600].map(width =>
      countTone('wardrobe', [width, 600, 2200], 'light')
    ),
    [1, 2, 3, 4, 6, 6, 8]
  );
});

test('서랍장은 높으면 단이 늘고 넓으면 두 줄이 된다', () => {
  const drawersOf = size => countTone('drawers', size, 'light');
  assert.deepEqual(
    [
      [800, 500, 500],
      [800, 500, 1200],
      [1400, 500, 750],
    ].map(drawersOf),
    [2, 5, 6]
  );
});

test('거실장과 주방 수납장은 폭 약 600mm마다 칸이 는다', () => {
  assert.deepEqual(
    [600, 1200, 1800].map(width =>
      countTone('tvStand', [width, 420, 380], 'light')
    ),
    [1, 2, 3]
  );
  assert.deepEqual(
    [
      [1200, 600, 850],
      [1200, 600, 2100],
      [1800, 600, 2100],
    ].map(size => countTone('kitchenCabinet', size, 'light') - 1),
    [2, 4, 6],
    '상판 하나를 뺀 문짝 수'
  );
});

test('책장과 선반은 커져도 판 두께가 20mm이고 높이 약 350mm마다 칸이 는다', () => {
  for (const shape of ['bookshelf', 'openShelf']) {
    const levels = [];
    for (const size of [
      [800, 280, 1050],
      [1200, 400, 2020],
    ]) {
      const boards = placeShape(shape, size).parts.filter(
        ({ box }) => box.size[1] < 0.03
      );
      for (const { box } of boards)
        assert.equal(Math.round(box.size[1] * 1000), 20);
      levels.push(boards.length - 1);
    }
    assert.deepEqual(levels, [3, 6]);
  }
});

test('선반은 책장과 달리 뒤가 트여 있다', () => {
  const hasBack = shape => {
    const { box, parts } = placeShape(shape, [800, 300, 1800]);
    return parts.some(
      part =>
        part.box.size[0] > box.size[0] * 0.8 &&
        part.box.size[1] > box.size[1] * 0.8
    );
  };
  assert.deepEqual([hasBack('bookshelf'), hasBack('openShelf')], [true, false]);
});

test('장난감 정리함은 폭과 높이에 따라 통이 는다', () => {
  assert.deepEqual(
    [
      [350, 300, 300],
      [1050, 300, 900],
    ].map(size => countTone('toyOrganizer', size, 'light')),
    [1, 9]
  );
});

test('냉장고는 고른 규격의 도어 구성을 따르고 직접 입력하면 4도어로 보인다', () => {
  const shapeByLabel = [
    [/^1도어/, 'fridgeOneDoor'],
    [/^2도어/, 'fridgeTwoDoor'],
    [/^양문형/, 'fridgeSideBySide'],
    [/^4도어/, 'fridge'],
    [/^스탠드형/, 'kimchiFridge'],
    [/^뚜껑형/, 'kimchiChest'],
  ];
  const itemIds = ['refrigerator', 'kimchi-refrigerator'];
  for (const { id, name, variants } of ITEMS) {
    if (!itemIds.includes(id)) continue;
    for (const variant of variants) {
      const expected = shapeByLabel.find(([label]) =>
        label.test(variant.label)
      )?.[1];
      assert.ok(expected, `도어 구성을 모르는 규격: ${variant.label}`);
      assert.equal(
        pickItemShape({ itemId: id, label: name, variantId: variant.id }),
        expected,
        variant.label
      );
    }
  }
  assert.equal(
    pickItemShape({ itemId: 'refrigerator', label: '냉장고' }),
    'fridge'
  );
});

test('TV는 화면이 커져도 테두리가 15mm이고 받침대 없이 바닥에 닿는다', () => {
  for (const size of [
    [1226, 40, 709],
    [1901, 27, 1087],
  ]) {
    const { box, parts } = placeShape('tv', size);
    const screen = parts.find(part => part.tone === 'dark');
    const frame = parts.find(part => part.tone !== 'dark');
    assert.equal(Math.round((box.size[0] - screen.box.size[0]) * 500), 15);
    assert.equal(Math.round((box.size[1] - screen.box.size[1]) * 500), 15);
    assert.ok(Math.abs(edges(frame.box)[1][0] - edges(box)[1][0]) < 1e-9);
  }
});

test('세탁건조타워는 문이 위아래 두 개이고 세탁기는 하나다', () => {
  const doorHeights = (shape, size) =>
    new Set(
      placeShape(shape, size)
        .parts.filter(part => part.tone === 'light')
        .map(part => Math.round(part.box.center[1] * 1000))
    ).size;
  assert.equal(doorHeights('washerDryerTower', [700, 830, 1890]), 2);
  assert.equal(doorHeights('dryer', [700, 824, 990]), 1);
});

test('자전거처럼 긴 짐은 가로와 깊이 중 어느 쪽이 길어도 같은 모양이다', () => {
  for (const shape of LENGTHWISE) {
    const sizes = size =>
      ['main', 'light', 'dark'].map(tone =>
        partSizesMm(placeShape(shape, size), tone)
      );
    assert.deepEqual(sizes([1700, 600, 1000]), sizes([600, 1700, 1000]), shape);
  }
});

test('자전거 바퀴는 앞뒤 두 개이고 바닥에 닿는다', () => {
  const { box, parts } = placeShape('bicycle', [600, 1700, 1000]);
  const touching = parts
    .filter(part => Math.abs(edges(part.box)[1][0] - edges(box)[1][0]) < 1e-6)
    .map(part => Math.sign(part.box.center[2] - box.center[2]));
  assert.deepEqual([...new Set(touching)].sort(), [-1, 1]);
});

test('전신거울은 커져도 테두리가 30mm이고 두께가 있을 때만 뒤 지지대가 있다', () => {
  for (const size of [
    [400, 40, 1500],
    [900, 40, 1900],
  ]) {
    const { box, parts } = placeShape('mirror', size);
    const [glass] = parts.filter(part => part.tone === 'light');
    assert.equal(Math.round((box.size[0] - glass.box.size[0]) * 500), 30);
    assert.equal(countTone('mirror', size, 'dark'), 0);
  }
  assert.ok(countTone('mirror', [500, 450, 1600], 'dark') > 0);
});

test('건조대는 깊어지면 가로 살이 약 80mm마다 는다', () => {
  assert.deepEqual(
    [400, 560, 800].map(depth =>
      countTone('dryingRack', [1200, depth, 1000], 'light')
    ),
    [6, 8, 11]
  );
});

test('목록에서 고른 짐은 이름을 바꿔도 품목에 맞는 모양을 쓴다', () => {
  const shapeOf = (itemId, label) => pickItemShape({ itemId, label });

  assert.deepEqual(
    [
      shapeOf('sofa', '소파 테이블 옆 소파'),
      shapeOf('dining-chair', '접는 것'),
      shapeOf('kids-chair', '유아의자'),
      shapeOf('office-chair', '사무용 의자'),
      shapeOf('massage-chair', '안마의자'),
      shapeOf(null, '안마의자'),
      shapeOf('bed-frame', '큰 것'),
      shapeOf('mattress', '침대'),
      shapeOf('crib', '아기침대'),
      shapeOf('play-mat', '놀이매트'),
      ...[
        'wardrobe',
        'closet',
        'drawer-chest',
        'dressing-table',
        'nightstand',
        'tv-stand',
        'kitchen-cabinet',
        'bookcase',
        'shelf',
        'toy-organizer',
        'safe',
        'tv',
        'monitor',
        'washing-machine',
        'dryer',
        'washer-dryer-tower',
        'dishwasher',
        'clothing-care-machine',
        'microwave',
        'oven',
        'air-purifier',
        'standing-air-conditioner',
        'outdoor-unit',
        'desktop-computer',
        'full-length-mirror',
        'clothes-rack',
        'drying-rack',
        'stroller',
        'bicycle',
        'exercise-bike',
        'treadmill',
        'piano',
        'flower-pot',
        'suitcase',
        'camping-box',
      ].map(itemId => shapeOf(itemId, '짐')),
    ],
    [
      'sofa',
      'chair',
      'kidsChair',
      'officeChair',
      'massageChair',
      'chair',
      'bed',
      'mattress',
      'crib',
      'playMat',
      'wardrobe',
      'wardrobe',
      'drawers',
      'dressingTable',
      'nightstand',
      'tvStand',
      'kitchenCabinet',
      'bookshelf',
      'openShelf',
      'toyOrganizer',
      'safe',
      'tv',
      'monitor',
      'washer',
      'dryer',
      'washerDryerTower',
      'dishwasher',
      'clothingCare',
      'microwave',
      'oven',
      'airPurifier',
      'standingAircon',
      'outdoorUnit',
      'desktop',
      'mirror',
      'clothesRack',
      'dryingRack',
      'stroller',
      'bicycle',
      'exerciseBike',
      'treadmill',
      'piano',
      'flowerPot',
      'suitcase',
      'campingBox',
    ]
  );
});

test('빠졌던 가구와 가전은 품목마다 알맞은 모양을 쓴다', () => {
  const expected = {
    'wall-air-conditioner': 'wallAircon',
    'window-air-conditioner': 'windowAircon',
    freezer: 'fridgeOneDoor',
    'wine-cellar': 'wineCellar',
    'water-purifier': 'waterPurifier',
    'gas-range': 'gasRange',
    'electric-fan': 'electricFan',
    dehumidifier: 'dehumidifier',
    'robot-vacuum': 'robotVacuum',
    'cordless-vacuum': 'cordlessVacuum',
    'shoe-cabinet': 'wardrobe',
    'display-cabinet': 'displayCabinet',
    'bunk-bed': 'bunkBed',
    'stone-bed': 'stoneBed',
    'dining-bench': 'table',
    recliner: 'recliner',
    'desk-drawer-unit': 'drawers',
    trolley: 'trolley',
    'folding-mattress': 'foldingMattress',
    'floor-lamp': 'floorLamp',
    rug: 'rug',
    'cat-tower': 'catTower',
    crock: 'crock',
    'golf-bag': 'golfBag',
    'recycling-bin': 'recyclingBin',
    'bedding-bundle': 'beddingBundle',
  };
  assert.deepEqual(
    Object.fromEntries(
      Object.keys(expected).map(itemId => [
        itemId,
        pickItemShape({ itemId, label: '짐' }),
      ])
    ),
    expected
  );
});

test('새로 넣은 가구와 소품은 상자가 아니라 알맞은 모양을 쓴다', () => {
  const expected = {
    'side-table': 'table',
    'kitchen-island': 'kitchenCabinet',
    'display-table': 'table',
    'console-table': 'table',
    'storage-cabinet': 'kitchenCabinet',
    'slim-cabinet': 'slimCabinet',
    'wall-shelf': 'wallShelf',
    'storage-bench': 'storageBench',
    'shop-counter': 'kitchenCabinet',
    'display-rack': 'openShelf',
    showcase: 'displayCabinet',
    'bar-stool': 'barStool',
    heater: 'heater',
    'projector-screen': 'projectorScreen',
    speaker: 'speaker',
    printer: 'printer',
    'picture-frame': 'mirror',
    'window-blind': 'rug',
    partition: 'partition',
    'trash-bin': 'trashBin',
    'instrument-case': 'instrumentCase',
    'pet-house': 'petHouse',
  };
  assert.deepEqual(
    Object.fromEntries(
      Object.keys(expected).map(itemId => [
        itemId,
        pickItemShape({ itemId, label: '짐' }),
      ])
    ),
    expected
  );
});

test('박스는 고른 규격의 재질에 맞는 모양을 쓰고 직접 입력하면 종이 상자다', () => {
  const shapeOf = variantId =>
    pickItemShape({ itemId: null, variantId, label: '책 박스' });
  assert.deepEqual(
    [
      'box-large',
      'danpla-small',
      'danpla-daiso',
      'crate-large',
      'living-box-65',
      undefined,
    ].map(shapeOf),
    ['carton', 'danplaBox', 'danplaBox', 'plasticCrate', 'livingBox', 'carton']
  );
});

test('이름이 비슷한 품목도 알맞은 모양을 고르고 모르는 품목은 상자가 된다', () => {
  const shapeOf = label => pickItemShape({ itemId: null, label });

  assert.deepEqual(
    ['3인용 소파', '소파 테이블', '식탁의자', '4인 식탁', '이름 모를 짐'].map(
      shapeOf
    ),
    ['sofa', 'table', 'chair', 'table', 'crate']
  );
  assert.deepEqual(
    [
      '거울',
      '실내자전거',
      '아이 자전거',
      '디지털 피아노',
      '피아노 의자',
      '여행 캐리어',
      '캠핑 박스',
      '빨래 건조대',
      '건조기',
      '큰 화분',
    ].map(shapeOf),
    [
      'mirror',
      'exerciseBike',
      'bicycle',
      'piano',
      'chair',
      'suitcase',
      'campingBox',
      'dryingRack',
      'washer',
      'flowerPot',
    ]
  );
  assert.equal(
    pickItemShape({ itemId: null, label: 'desktop-computer' }),
    'crate'
  );
});

test('같은 크기의 부품은 묶고 종류가 너무 많으면 드문 크기만 한 묶음으로 합친다', () => {
  const part = (width, index) => ({
    unitId: `u:${index}`,
    colorIndex: 0,
    shade: 0,
    parts: [
      { tone: 'main', box: { center: [index, 0, 0], size: [width, 1, 1] } },
    ],
  });
  const same = groupInstances(
    Array.from({ length: 500 }, (_, index) => part(1, index))
  );
  assert.equal(same.length, 1);
  assert.equal(same[0].instances.length, 500);

  const rare = Array.from({ length: 500 }, (_, index) =>
    part(2 + index / 100, index)
  );
  const common = Array.from({ length: 20 }, (_, index) =>
    part(1 + (index % 10) / 100, index)
  );
  const varied = groupInstances([...rare, ...common]);
  const rounded = varied.filter(group => group.size);
  const total = varied.reduce((sum, group) => sum + group.instances.length, 0);

  assert.equal(varied.length, 48);
  assert.equal(rounded.length, 47);
  assert.equal(total, 520);
  assert.equal(
    rounded.filter(group => group.instances.length === 2).length,
    10,
    '자주 쓰는 크기는 둥글게 남는다'
  );
});

test('부품 크기가 상한과 같으면 모두 둥글게 두고 하나라도 넘으면 넘친 만큼만 합친다', () => {
  const units = count =>
    Array.from({ length: count }, (_, index) => ({
      colorIndex: 0,
      shade: 0,
      parts: [
        {
          tone: 'main',
          box: { center: [index, 0, 0], size: [1 + index / 100, 1, 1] },
        },
      ],
    }));
  const summary = count => {
    const groups = groupInstances(units(count));
    return {
      groups: groups.length,
      merged: groups.find(group => !group.size)?.instances.length ?? 0,
    };
  };

  assert.deepEqual(summary(48), { groups: 48, merged: 0 });
  assert.deepEqual(summary(49), { groups: 48, merged: 2 });
});

test('모서리를 둥글릴 수 없는 얇은 부품은 크기가 달라도 한 묶음으로 그린다', () => {
  const unit = (size, index) => ({
    colorIndex: index,
    shade: 0,
    parts: [{ tone: 'main', box: { center: [index, 0, 0], size } }],
  });
  const thin = Array.from({ length: 60 }, (_, index) =>
    unit([0.04, 1 + index / 100, 1], index)
  );
  const thick = [unit([1, 1, 1], 60), unit([2, 1, 1], 61), unit([1, 1, 1], 62)];
  const groups = groupInstances([...thin, ...thick]);

  assert.deepEqual(
    groups
      .map(({ size, instances }) => [size, instances.length])
      .sort((x, y) => x[1] - y[1]),
    [
      [[2, 1, 1], 1],
      [[1, 1, 1], 2],
      [null, 60],
    ]
  );
});

test('카메라 거리는 화면 비율과 방향이 달라도 모든 모서리를 화면에 담는다', () => {
  const box = { center: [2, 1, -1], size: [8, 3, 2] };
  const fov = 35;
  const tanV = Math.tan((fov * Math.PI) / 360);

  for (const aspect of [0.7, 1.3, 2.4]) {
    for (const direction of [
      [0.75, 0.55, 0.9],
      [0, 0.12, 1],
      [0, 1, 0.001],
    ]) {
      const distance = fitDistance(box, direction, fov, aspect);
      const length = Math.hypot(...direction);
      const back = direction.map(value => value / length);
      const rightLength = Math.hypot(back[2], back[0]);
      const right = [back[2] / rightLength, 0, -back[0] / rightLength];
      const up = [
        back[1] * right[2] - back[2] * right[1],
        back[2] * right[0] - back[0] * right[2],
        back[0] * right[1] - back[1] * right[0],
      ];
      const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      let widest = 0;
      for (const sx of [-1, 1])
        for (const sy of [-1, 1])
          for (const sz of [-1, 1]) {
            const corner = [
              (sx * box.size[0]) / 2,
              (sy * box.size[1]) / 2,
              (sz * box.size[2]) / 2,
            ];
            const depth = distance - dot(corner, back);
            widest = Math.max(
              widest,
              Math.abs(dot(corner, right)) / (depth * tanV * aspect),
              Math.abs(dot(corner, up)) / (depth * tanV)
            );
          }
      assert.ok(widest <= 1 && widest > 0.8, `채운 비율 ${widest}`);
    }
  }
});

test('차량 없이 펼친 짐은 바닥 안에서 서로 겹치지 않고 모두 보인다', () => {
  const units = Array.from({ length: 60 }, (_, index) => ({
    ...T01_ORIGINAL_UNITS[0],
    id: `row-${index % 7}:${index}:0`,
    rowId: `row-${index % 7}`,
    packedSize: {
      widthMm: 300 + ((index * 370) % 2100),
      depthMm: 250 + ((index * 230) % 900),
      heightMm: 200 + ((index * 410) % 1900),
    },
  }));
  const { placed, floor } = buildFloorModel(units);

  assert.deepEqual(
    placed.map(({ unitId }) => unitId),
    units.map(({ id }) => id)
  );
  const [[left, right], , [back, front]] = edges(floor);
  const boxes = placed.map(({ box }) => edges(box));
  boxes.forEach(([x, y, z], index) => {
    assert.ok(Math.abs(y[0]) < 1e-9);
    assert.ok(x[0] >= left && x[1] <= right && z[0] >= back && z[1] <= front);
    for (const [otherX, , otherZ] of boxes.slice(index + 1))
      assert.ok(
        x[1] <= otherX[0] ||
          otherX[1] <= x[0] ||
          z[1] <= otherZ[0] ||
          otherZ[1] <= z[0]
      );
  });
});

test('computeCameraFrame은 뷰포트가 0이면 null을 돌려주고 안전 영역 안에 경계를 담는다', () => {
  const bounds = { center: [2, 1, -1], size: [8, 3, 2] };
  const fov = 35;

  assert.equal(
    computeCameraFrame({
      bounds,
      direction: [0.85, 0.6, 1],
      fovDegrees: fov,
      viewport: { width: 0, height: 300 },
    }),
    null
  );
  assert.equal(
    computeCameraFrame({
      bounds,
      direction: [0.85, 0.6, 1],
      fovDegrees: fov,
      viewport: { width: 400, height: 0 },
    }),
    null
  );

  const viewports = [
    { width: 320, height: 256 },
    { width: 390, height: 338 },
    { width: 511, height: 392 },
    { width: 865, height: 500 },
    { width: 1025, height: 500 },
  ];
  const directions = [
    [0.85, 0.6, 1],
    [0, 1, 0.001],
    [0, 0.1, 1],
  ];
  const tanV = Math.tan((fov * Math.PI) / 360);

  for (const viewport of viewports) {
    for (const direction of directions) {
      for (const bottom of [0, 68, 96]) {
        const frame = computeCameraFrame({
          bounds,
          direction,
          fovDegrees: fov,
          viewport,
          insets: { bottom },
        });
        assert.ok(frame);
        assert.deepEqual(frame.target, bounds.center);
        assert.equal(frame.viewOffset === null, bottom === 0);

        const len = Math.hypot(...direction);
        const back = direction.map(v => v / len);
        const hLen = Math.hypot(back[2], back[0]) || 1;
        const right = [back[2] / hLen, 0, -back[0] / hLen];
        const up = [
          back[1] * right[2] - back[2] * right[1],
          back[2] * right[0] - back[0] * right[2],
          back[0] * right[1] - back[1] * right[0],
        ];
        const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
        const offsetX = frame.viewOffset?.offsetX ?? 0;
        const offsetY = frame.viewOffset?.offsetY ?? 0;
        const aspect = viewport.width / viewport.height;

        const project = point => {
          const depth = frame.distance - dot(point, back);
          const fullW = 2 * depth * tanV * aspect;
          const fullH = 2 * depth * tanV;
          const leftEdge = -0.5 * fullW + (offsetX * fullW) / viewport.width;
          const topEdge = 0.5 * fullH - (offsetY * fullH) / viewport.height;
          const sx = ((dot(point, right) - leftEdge) / fullW) * viewport.width;
          const sy = ((topEdge - dot(point, up)) / fullH) * viewport.height;
          return { sx, sy };
        };

        const centerScreen = project([0, 0, 0]);
        assert.ok(
          Math.abs(
            centerScreen.sx - (frame.safeRect.left + frame.safeRect.right) / 2
          ) < 0.01
        );
        assert.ok(
          Math.abs(
            centerScreen.sy - (frame.safeRect.top + frame.safeRect.bottom) / 2
          ) < 0.01
        );

        for (const sxSign of [-1, 1]) {
          for (const sySign of [-1, 1]) {
            for (const szSign of [-1, 1]) {
              const corner = [
                (sxSign * bounds.size[0]) / 2,
                (sySign * bounds.size[1]) / 2,
                (szSign * bounds.size[2]) / 2,
              ];
              const pt = project(corner);
              assert.ok(
                pt.sx >= frame.safeRect.left - 0.5 &&
                  pt.sx <= frame.safeRect.right + 0.5,
                `가로 범위 초과 (${viewport.width}x${viewport.height}, bottom=${bottom}): ${pt.sx}`
              );
              assert.ok(
                pt.sy >= frame.safeRect.top - 0.5 &&
                  pt.sy <= frame.safeRect.bottom + 0.5,
                `세로 범위 초과 (${viewport.width}x${viewport.height}, bottom=${bottom}): ${pt.sy} > ${frame.safeRect.bottom}`
              );
            }
          }
        }
      }
    }
  }
});
