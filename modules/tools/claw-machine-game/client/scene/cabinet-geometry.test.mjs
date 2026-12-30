import assert from 'node:assert/strict';
import test from 'node:test';

import { Color, Mesh, Raycaster, Vector3 } from 'three';

import { MACHINES } from '../../domain/machines.ts';
import { cabinetGeometry } from './cabinet-geometry.ts';
import { THEMES } from './machine-themes.ts';

/** 시선이 처음 닿는 삼각형의 세 꼭짓점 색을 확인한다. */
function assertSurfaceColor(geometry, origin, direction, expected, label) {
  const ray = new Raycaster(origin, direction);
  const [hit] = ray.intersectObject(new Mesh(geometry));
  assert.ok(hit, label);
  const { a, b, c } = hit.face;
  for (const index of [a, b, c]) {
    const color = new Color().fromBufferAttribute(
      geometry.attributes.color,
      index
    );
    assert.equal(`#${color.getHexString()}`, expected, label);
  }
}

function assertSharedShape(first, second) {
  for (const part of ['body', 'roof'])
    for (const name of ['position', 'normal'])
      assert.ok(
        first[part].attributes[name] === second[part].attributes[name],
        `${part} ${name}`
      );
}

test('같은 기계를 다시 그려도 도형을 새로 만들지 않는다', () => {
  const first = cabinetGeometry(MACHINES.medium);
  const second = cabinetGeometry(MACHINES.medium);

  assert.equal(second.body, first.body);
  assert.equal(second.roof, first.roof);
});

test('테마가 달라도 치수가 같은 기계는 모양을 함께 쓴다', () => {
  assertSharedShape(
    cabinetGeometry(MACHINES.small),
    cabinetGeometry(MACHINES['small-dino'])
  );
});

test('출구 치수의 속성 순서가 달라도 같은 모양을 쓴다', () => {
  const machine = MACHINES.medium;
  const { x, z, size, depth, rimHeight } = machine.chute;
  assertSharedShape(
    cabinetGeometry(machine),
    cabinetGeometry({ ...machine, chute: { depth, size, x, z, rimHeight } })
  );
});

test('따로 그리는 출구 턱의 높이만 바뀌면 몸통과 지붕을 함께 쓴다', () => {
  const machine = MACHINES.medium;
  const chute = { ...machine.chute, rimHeight: machine.chute.rimHeight + 1 };
  assertSharedShape(
    cabinetGeometry(machine),
    cabinetGeometry({ ...machine, chute })
  );
});

test('모든 기계의 뒷벽과 바닥, 지붕에 각 부위의 테마 색이 칠해진다', () => {
  const down = new Vector3(0, -1, 0);
  const back = new Vector3(0, 0, -1);
  for (const machine of Object.values(MACHINES)) {
    const { id, height } = machine;
    const { body, roof } = cabinetGeometry(machine);
    const theme = THEMES[id];
    const inside = new Vector3(0, height / 2, 0);
    const above = new Vector3(0, height + 5, 0);
    assertSurfaceColor(body, inside, back, theme.body, `${id} 뒷벽`);
    assertSurfaceColor(body, inside, down, theme.floor, `${id} 바닥`);
    assertSurfaceColor(roof, above, down, theme.body, `${id} 지붕`);
  }
});

test('기계 높이만 늘리면 지붕도 그만큼 높아진다', () => {
  const machine = MACHINES.medium;
  const { roof } = cabinetGeometry(machine);
  const { roof: taller } = cabinetGeometry({
    ...machine,
    height: machine.height + 1,
  });
  roof.computeBoundingBox();
  taller.computeBoundingBox();
  const difference = taller.boundingBox.max.y - roof.boundingBox.max.y;
  assert.ok(Math.abs(difference - 1) < 1e-5, `높이 차이 ${difference}`);
});
