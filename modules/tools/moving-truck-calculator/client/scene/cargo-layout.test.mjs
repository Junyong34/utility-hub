import assert from 'node:assert/strict';
import test from 'node:test';

import {
  FIXTURE_DATA,
  T01_ORIGINAL_UNITS,
  T01_RESULT,
  TWO_VEHICLE_RESULT,
  TWO_VEHICLE_UNITS,
} from '../../domain/test-fixtures.ts';
import {
  CARGO_MOVE_MS,
  CARGO_VIEW_DIRECTION,
  CargoMotion,
  layoutCargo,
} from './cargo-layout.ts';
import { buildSceneModel } from './scene-model.ts';

const { vehicles } = FIXTURE_DATA;

function loadModel(activeSlot = 0) {
  return buildSceneModel({
    units: T01_ORIGINAL_UNITS,
    vehicles,
    plan: T01_RESULT.plans[0],
    combinationId: T01_RESULT.plans[0].combinations.find(
      ({ loads }) => loads.length > 0
    ).combinationId,
    activeSlot,
  });
}

function twoVehicleModel(activeSlot) {
  return buildSceneModel({
    units: TWO_VEHICLE_UNITS,
    vehicles,
    plan: TWO_VEHICLE_RESULT.plans[0],
    combinationId: 'a-b',
    activeSlot,
  });
}

/** 시드를 고정한 난수. 실패를 같은 입력으로 다시 볼 수 있다. */
function seeded(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/** 크기·자세·수량이 제각각인 짐을 실은 것으로 꾸민다. 좌표 자체는 겹쳐도 된다. */
function randomEntry(seed, rowCount, truck) {
  const random = seeded(seed);
  const placed = [];
  for (let row = 0; row < rowCount; row += 1) {
    const size = [0, 1, 2].map(() => 0.1 + Math.round(random() * 190) / 100);
    const count = 1 + Math.floor(random() * 6);
    for (let index = 0; index < count; index += 1) {
      const turned = random() < 0.3 ? [size[1], size[2], size[0]] : size;
      const center = [random() * 3, random() * 1.5, -random() * 1.5];
      placed.push({
        unitId: `r${row}-${index}`,
        label: `짐 ${row}`,
        shape: 'crate',
        box: { center, size: turned },
        parts: [{ tone: 'main', box: { center, size: turned } }],
        lying: false,
        colorIndex: row,
        shade: 0,
      });
    }
  }
  return { ...truck, placed };
}

const moved = (unit, layout) => ({
  center: unit.box.center.map(
    (value, axis) => value + layout.offsets.get(unit.unitId)[axis]
  ),
  size: unit.box.size,
});
const low = (box, axis) => box.center[axis] - box.size[axis] / 2;
const high = (box, axis) => box.center[axis] + box.size[axis] / 2;
const intersects = (a, b) =>
  [0, 1, 2].every(
    axis =>
      low(a, axis) < high(b, axis) - 1e-9 && high(a, axis) > low(b, axis) + 1e-9
  );

/** point에서 카메라 쪽으로 쏜 선이 box에 막히는지 본다. */
function blocks(box, point) {
  let near = 1e-6;
  let far = Infinity;
  for (const axis of [0, 1, 2]) {
    const slope = CARGO_VIEW_DIRECTION[axis];
    near = Math.max(near, (low(box, axis) - point[axis]) / slope);
    far = Math.min(far, (high(box, axis) - point[axis]) / slope);
  }
  return near < far - 1e-9;
}

const RANDOM_CASES = [0.6, 1.3, 2.4].flatMap(aspect =>
  [1, 4, 12, 40].map((rows, index) => ({
    aspect,
    entry: randomEntry(index * 97 + 11, rows, loadModel().trucks[0]),
  }))
);

test('차에 실린 짐을 빠짐없이 한 번씩 바닥에 내려놓고 서로 겹치지 않는다', () => {
  for (const { aspect, entry } of RANDOM_CASES) {
    const layout = layoutCargo({ entry, outside: [], aspect });
    assert.deepEqual(
      [...layout.offsets.keys()].sort(),
      entry.placed.map(unit => unit.unitId).sort()
    );
    const boxes = entry.placed.map(unit => moved(unit, layout));
    boxes.forEach((box, index) => {
      assert.ok(Math.abs(low(box, 1) - entry.truck.groundY) < 1e-9, '바닥');
      assert.ok(low(box, 2) >= high(entry.truck.cargo, 2) + 0.3 - 1e-9, '옆');
      for (const other of boxes.slice(index + 1)) {
        assert.ok(!intersects(box, other), '겹침');
      }
      for (const axis of [0, 1, 2]) {
        assert.ok(low(box, axis) >= low(layout.bounds, axis) - 1e-9);
        assert.ok(high(box, axis) <= high(layout.bounds, axis) + 1e-9);
      }
    });
  }
});

test('꺼내 보는 시점에서 어떤 짐의 윗면도 다른 짐에 가려지지 않는다', () => {
  for (const { aspect, entry } of RANDOM_CASES) {
    const layout = layoutCargo({ entry, outside: [], aspect });
    const boxes = entry.placed.map(unit => moved(unit, layout));
    boxes.forEach((box, index) => {
      const top = [box.center[0], high(box, 1), box.center[2]];
      boxes.forEach((other, otherIndex) => {
        if (index === otherIndex) return;
        assert.ok(!blocks(other, top), entry.placed[index].unitId);
      });
    });
  }
});

test('입력 순서가 달라도 같은 자리에 놓는다', () => {
  const entry = randomEntry(5, 9, loadModel().trucks[0]);
  const reversed = { ...entry, placed: [...entry.placed].reverse() };
  const place = target =>
    [...layoutCargo({ entry: target, outside: [], aspect: 1.3 }).offsets].sort(
      ([a], [b]) => a.localeCompare(b)
    );
  assert.deepEqual(place(entry), place(reversed));
});

test('같은 행의 같은 부품만 묶어 실은 수를 센다', () => {
  const [truck] = loadModel().trucks;
  const base = randomEntry(3, 1, truck).placed[0];
  const unit = (unitId, label, colorIndex) => ({
    ...base,
    unitId,
    label,
    colorIndex,
  });
  const { groups } = layoutCargo({
    entry: {
      ...truck,
      placed: [
        unit('a-1', '상자', 0),
        unit('b-1', '상자', 1),
        unit('a-2', '상자', 0),
        unit('c-1', '장롱 · 왼쪽', 2),
        unit('c-2', '장롱 · 오른쪽', 2),
      ],
    },
    outside: [],
    aspect: 1.3,
  });
  assert.deepEqual(
    groups.map(({ label, unitIds }) => [label, unitIds]).sort(),
    [
      ['상자', ['a-1', 'a-2']],
      ['상자', ['b-1']],
      ['장롱 · 오른쪽', ['c-2']],
      ['장롱 · 왼쪽', ['c-1']],
    ].sort()
  );
});

test('한 대만 볼 때 못 실은 짐은 그대로 두고, 전체 보기에서는 그 차 후문 옆으로 옮긴다', () => {
  const single = twoVehicleModel(0);
  const singleLayout = layoutCargo({
    entry: single.trucks[0],
    outside: single.outside,
    aspect: 1.3,
  });
  assert.deepEqual(
    [...singleLayout.offsets.keys()],
    single.trucks[0].placed.map(unit => unit.unitId)
  );
  assert.deepEqual(singleLayout.outsideOffset, [0, 0, 0]);

  const all = twoVehicleModel('all');
  const entry = all.trucks[1];
  const stray = { ...entry.placed[0], unitId: 'stray' };
  stray.box = { center: [40, 0, 0], size: [1, 1, 1] };
  const layout = layoutCargo({
    entry,
    outside: [stray],
    aspect: 1.3,
    gatherOutside: true,
  });
  const rear = Math.max(...entry.truck.doorLeaves.map(leaf => high(leaf, 0)));
  const x = stray.box.center[0] + layout.outsideOffset[0] - 0.5;
  assert.ok(x > rear && x < rear + 1);
  assert.ok(!layout.offsets.has('stray'));
});

test('꺼냈다가 다시 실으면 처음 좌표로 정확히 돌아가고 중간에 방향을 바꿔도 튀지 않는다', () => {
  const [entry] = loadModel().trucks;
  const layout = layoutCargo({ entry, outside: [], aspect: 1.3 });
  const motion = new CargoMotion();
  const at = () => entry.placed.map(unit => [...motion.offsetOf(unit.unitId)]);
  const zero = entry.placed.map(() => [0, 0, 0]);

  assert.deepEqual(at(), zero);
  motion.show({ layout, open: true });
  assert.deepEqual(at(), zero);
  assert.equal(motion.moving, true);

  motion.advance(CARGO_MOVE_MS / 2);
  const middle = at();
  assert.notDeepEqual(middle, zero);
  motion.show({ layout, open: false });
  assert.deepEqual(at(), middle);
  assert.equal(motion.remainingMs, CARGO_MOVE_MS / 2);

  motion.show({ layout, open: true });
  motion.advance(CARGO_MOVE_MS);
  assert.equal(motion.moving, false);
  assert.deepEqual(
    at(),
    entry.placed.map(unit => layout.offsets.get(unit.unitId))
  );

  motion.show({ layout, open: false });
  motion.advance(CARGO_MOVE_MS);
  assert.equal(motion.moving, false);
  assert.deepEqual(at(), zero);
});

test('배치가 바뀌면 진행 중이던 전환을 버리고 실은 상태에서 시작한다', () => {
  const [entry] = loadModel().trucks;
  const layout = layoutCargo({ entry, outside: [], aspect: 1.3 });
  const motion = new CargoMotion();
  motion.show({ layout, open: true });
  motion.advance(CARGO_MOVE_MS / 2);
  motion.show(null);
  assert.equal(motion.moving, false);
  assert.equal(motion.progress, 0);
  assert.deepEqual(motion.offsetOf(entry.placed[0].unitId), [0, 0, 0]);
});
