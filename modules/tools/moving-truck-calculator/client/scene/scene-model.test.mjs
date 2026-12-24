import assert from 'node:assert/strict';
import test from 'node:test';

import {
  T01_ORIGINAL_UNITS,
  T01_RESULT,
  TWO_VEHICLE_RESULT,
  TWO_VEHICLE_UNITS,
  FIXTURE_DATA,
} from '../../domain/test-fixtures.ts';
import { ITEM_SHAPES, pickItemShape } from './item-shape.ts';
import {
  buildFloorModel,
  buildSceneModel,
  fitDistance,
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

  assert.equal(fronts.length, 3);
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

test('이름이 비슷한 품목도 알맞은 모양을 고르고 모르는 품목은 상자가 된다', () => {
  const shapeOf = label => pickItemShape({ itemId: null, label });

  assert.deepEqual(
    ['3인용 소파', '소파 테이블', '식탁의자', '4인 식탁', '이름 모를 짐'].map(
      shapeOf
    ),
    ['sofa', 'table', 'chair', 'table', 'crate']
  );
  assert.equal(
    pickItemShape({ itemId: 'desktop-computer', label: '컴퓨터 본체' }),
    'crate'
  );
});

test('같은 크기의 부품은 묶고 종류가 너무 많으면 한 묶음으로 합친다', () => {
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

  const varied = groupInstances(
    Array.from({ length: 500 }, (_, index) => part(1 + index / 100, index))
  );
  assert.equal(varied.length, 1);
  assert.equal(varied[0].size, null);
  assert.equal(varied[0].instances.length, 500);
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
