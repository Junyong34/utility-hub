import assert from 'node:assert/strict';
import test from 'node:test';

import { VEHICLES } from '../../domain/vehicles.ts';
import { buildTruckShape } from './truck-shape.ts';

const shapes = VEHICLES.map(vehicle => ({
  vehicle,
  shape: buildTruckShape(vehicle),
}));

function partRange({ profile, y }) {
  const axis = index => {
    const values = profile.map(point => point[index]);
    return [Math.min(...values), Math.max(...values)];
  };
  return [axis(0), [Math.min(...y), Math.max(...y)], axis(1)];
}

test('차체와 기둥은 짐을 싣는 안쪽 공간을 침범하지 않는다', () => {
  for (const { vehicle, shape } of shapes) {
    const { length, width, height } = vehicle.innerMm;
    for (const part of [...shape.body, ...shape.shell]) {
      const overlaps = partRange(part).every(
        ([min, max], axis) =>
          min < [length, width, height][axis] - 1e-6 && max > 1e-6
      );
      assert.ok(!overlaps, `${vehicle.label}: ${JSON.stringify(part)}`);
    }
  }
});

test('모든 바퀴는 지면에 닿고 그 아래로 내려가는 부품은 없다', () => {
  for (const { vehicle, shape } of shapes) {
    for (const wheel of shape.wheels) {
      assert.ok(Math.abs(wheel.z - wheel.radius + shape.bedMm) < 1e-6);
    }
    for (const part of shape.body) {
      assert.ok(partRange(part)[2][0] > -shape.bedMm, vehicle.label);
    }
  }
});

test('전체 길이와 축간거리가 같은 등급 실제 차량의 제원과 비슷하다', () => {
  // 포터Ⅱ 내장탑차, 마이티 2.5톤 내장탑차, 파비스 5.5톤 카고 크레인용 차량.
  const actual = [
    { length: 5170, wheelbase: 2640 },
    { length: 6570, wheelbase: 3600 },
    { length: 8625, wheelbase: 5005 },
  ];
  shapes.forEach(({ vehicle, shape }, index) => {
    const length = vehicle.innerMm.length - shape.cab.x[0];
    const axles = shape.wheels.map(wheel => wheel.x);
    const wheelbase = Math.max(...axles) - Math.min(...axles);
    assert.ok(Math.abs(length / actual[index].length - 1) < 0.05, `${length}`);
    assert.ok(
      Math.abs(wheelbase / actual[index].wheelbase - 1) < 0.05,
      `${wheelbase}`
    );
  });
});

test('톤수가 커질수록 캡이 높고 바퀴가 크며 적재함 바닥이 높다', () => {
  const measures = shapes.map(({ shape }) => [
    shape.cab.z[1] + shape.bedMm,
    Math.max(...shape.wheels.map(wheel => wheel.radius)),
    shape.bedMm,
  ]);
  for (const axis of [0, 1, 2]) {
    assert.ok(measures[0][axis] < measures[1][axis]);
    assert.ok(measures[1][axis] < measures[2][axis]);
  }
});

test('등록하지 않은 차량은 적재함 폭이 가까운 등급의 모습을 쓴다', () => {
  for (const { vehicle, shape } of shapes) {
    assert.deepEqual(buildTruckShape({ ...vehicle, id: 'rented' }), shape);
  }
});
