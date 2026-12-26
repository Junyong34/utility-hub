import assert from 'node:assert/strict';
import test from 'node:test';

import {
  TWO_VEHICLE_RESULT,
  FIXTURE_DATA,
} from '../../domain/test-fixtures.ts';
import { BOX_PRESETS, ITEMS } from '../../domain/items.ts';
import { getCargoMaterials } from './cargo-materials.ts';
import { groupCargo } from './cargo-parts.ts';
import { pickItemShape } from './item-shape.ts';
import { buildFloorModel, buildSceneModel } from './scene-model.ts';

const ORIENTATIONS = ['wdh', 'dwh', 'whd', 'hwd', 'dhw', 'hdw'];
/** 바구니 벽은 틈이 비치지 않게 2mm씩 겹쳐 그린다. */
const OVERLAP = 0.0021;

const toUnit = (id, itemId, size, more = {}) => ({
  id,
  rowId: id,
  itemId,
  variantId: null,
  label: id,
  packedSize: size,
  ...more,
});

const CATALOG = [
  ...ITEMS.flatMap(item => [
    toUnit(
      item.id,
      item.id,
      item.variants[0]?.size ?? { widthMm: 900, depthMm: 500, heightMm: 800 }
    ),
    ...item.variants.map(({ id, size }) =>
      toUnit(id, item.id, size, { variantId: id })
    ),
  ]),
  ...BOX_PRESETS.map(({ id, size }) =>
    toUnit(id, null, size, { variantId: id })
  ),
];

/** 한 짐을 주어진 방향으로 눕혀 실은 장면. */
function load(unit, orientation) {
  const [plan] = TWO_VEHICLE_RESULT.plans;
  const [, , combination] = plan.combinations;
  const { widthMm: w, depthMm: d, heightMm: h } = unit.packedSize;
  const [x, y, z] = [...orientation].map(axis => ({ w, d, h })[axis]);
  const placement = {
    unitId: unit.id,
    xMm: 100,
    yMm: 50,
    zMm: 300,
    orientation,
    extentMm: { x, y, z },
  };
  return buildSceneModel({
    units: [unit],
    vehicles: FIXTURE_DATA.vehicles,
    plan: {
      ...plan,
      combinations: [
        {
          ...combination,
          unplaced: [],
          loads: [{ ...combination.loads[1], placements: [placement] }],
        },
      ],
    },
    combinationId: combination.combinationId,
    activeSlot: combination.loads[1].slot,
  }).placed[0];
}

/** 행렬이 놓는 도형의 중심과 장면 축에 나란한 바깥 크기. */
function toBounds([a, b, c, , d, e, f, , g, h, i, , x, y, z]) {
  return {
    center: [x, y, z],
    size: [
      [a, d, g],
      [b, e, h],
      [c, f, i],
    ].map(row => row.reduce((sum, value) => sum + Math.abs(value), 0)),
  };
}

const drawnParts = unit =>
  groupCargo([unit]).flatMap(({ form, material, instances }) =>
    instances.map(({ matrix }) => ({
      form,
      material,
      matrix,
      ...toBounds(matrix),
    }))
  );

test('목록의 모든 품목과 박스는 담은 순서와 상관없이 정해진 재질을 쓴다', () => {
  for (const unit of CATALOG) {
    const shape = pickItemShape(unit);
    assert.deepEqual(
      getCargoMaterials(unit.itemId, shape, 0),
      getCargoMaterials(unit.itemId, shape, 1),
      unit.id
    );
  }
});

test('이름만 넣은 짐은 모양이 같은 품목의 재질을 쓰고 모르는 짐은 행마다 색이 다르다', () => {
  assert.deepEqual(
    getCargoMaterials(null, 'sofa'),
    getCargoMaterials('sofa', 'sofa')
  );
  assert.notEqual(
    getCargoMaterials(null, 'crate', 0).main.color,
    getCargoMaterials(null, 'crate', 1).main.color
  );
});

test('모든 짐은 어떤 방향으로 실어도 포장 경계 안에 그리고 면이 뒤집히지 않는다', () => {
  for (const unit of CATALOG)
    for (const orientation of ORIENTATIONS) {
      const placed = load(unit, orientation);
      for (const { center, size, matrix, form } of drawnParts(placed)) {
        const message = `${unit.id} ${orientation} ${form}`;
        center.forEach((value, axis) => {
          const slack = placed.box.size[axis] / 2 + OVERLAP;
          const reach =
            Math.abs(value - placed.box.center[axis]) + size[axis] / 2;
          // 기울인 막대의 끝은 네모난 경계보다 조금 나갈 수 있다.
          assert.ok(reach <= slack + 0.02, `${message} 축 ${axis}`);
        });
        const [a, b, c, , d, e, f, , g, h, i] = matrix;
        const determinant =
          a * (e * i - f * h) - d * (b * i - c * h) + g * (b * f - c * e);
        assert.ok(determinant > 0, message);
      }
    }
});

test('네모난 부품은 눕혀 실어도 모델이 정한 자리에 그린다', () => {
  const round = value => Math.round(value * 1e5) / 1e5 + 0;
  const size = { widthMm: 800, depthMm: 280, heightMm: 2020 };
  for (const orientation of ORIENTATIONS) {
    const unit = load(toUnit('책장', 'bookcase', size), orientation);
    const centers = parts =>
      parts.map(({ center }) => center.map(round).join()).sort();
    assert.deepEqual(
      centers(drawnParts(unit)),
      centers(unit.parts.map(({ box }) => box)),
      orientation
    );
  }
});

test('종이 상자의 테이프는 윗면에서 앞면으로 접혀 내려온다', () => {
  const preset = CATALOG.find(({ id }) => id === 'box-large');
  const unit = load(preset, 'wdh');
  const board = getCargoMaterials(null, 'carton').main.color;
  const tapes = drawnParts(unit).filter(
    ({ material }) => material.color !== board
  );
  const front = unit.box.center[2] + unit.box.size[2] / 2;
  const top = unit.box.center[1] + unit.box.size[1] / 2;
  assert.equal(tapes.length, 2);
  assert.ok(tapes.some(({ center }) => top - center[1] < 0.005));
  assert.ok(tapes.some(({ center }) => front - center[2] < 0.005));
});

test('같은 짐이 늘어도 그리는 묶음은 늘지 않는다', () => {
  const preset = CATALOG.find(({ id }) => id === 'crate-large');
  const groupsOf = count =>
    groupCargo(
      buildFloorModel(
        Array.from({ length: count }, (_, index) => ({
          ...preset,
          id: `${preset.id}:${index}`,
        }))
      ).placed
    );
  assert.equal(groupsOf(200).length, groupsOf(1).length);
});
