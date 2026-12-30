import assert from 'node:assert/strict';
import test from 'node:test';

import { Color } from 'three';

import { cabinetGeometry } from '../../../modules/tools/claw-machine-game/client/scene/cabinet-geometry.ts';
import { THEMES } from '../../../modules/tools/claw-machine-game/client/scene/machine-themes.ts';
import { MACHINES } from '../../../modules/tools/claw-machine-game/public.ts';

/** 도형에 칠해진 색을 모두 모은다. 테마 색과 견줄 수 있게 '#rrggbb'로 바꾼다. */
function colorsOf({ attributes: { color } }) {
  const colors = new Set();
  for (let index = 0; index < color.count; index += 1)
    colors.add(
      `#${new Color(color.getX(index), color.getY(index), color.getZ(index)).getHexString()}`
    );
  return colors;
}

test('같은 기계를 다시 그려도 도형을 새로 만들지 않는다', () => {
  const first = cabinetGeometry(MACHINES.medium);
  const second = cabinetGeometry(MACHINES.medium);

  assert.equal(second.body, first.body);
  assert.equal(second.roof, first.roof);
});

test('크기가 같은 기계는 모양을 함께 쓰고 색은 제 테마를 따른다', () => {
  const small = cabinetGeometry(MACHINES.small);
  const dino = cabinetGeometry(MACHINES['small-dino']);

  for (const part of ['body', 'roof'])
    for (const name of ['position', 'normal'])
      assert.equal(
        dino[part].attributes[name],
        small[part].attributes[name],
        `${part} ${name}`
      );
  for (const [id, { body, roof }] of [
    ['small', small],
    ['small-dino', dino],
  ]) {
    const other = id === 'small' ? 'small-dino' : 'small';
    assert.ok(colorsOf(body).has(THEMES[id].body), `${id} 몸통`);
    assert.ok(colorsOf(body).has(THEMES[id].floor), `${id} 바닥`);
    assert.ok(colorsOf(roof).has(THEMES[id].body), `${id} 지붕`);
    assert.ok(!colorsOf(body).has(THEMES[other].body), `${id}에 다른 기계 색`);
  }
});

test('이름이 같은 크기여도 치수가 다르면 제 모양을 갖는다', () => {
  const medium = cabinetGeometry(MACHINES.medium);
  const beans = cabinetGeometry(MACHINES['medium-beans']);

  medium.roof.computeBoundingBox();
  beans.roof.computeBoundingBox();
  const taller = beans.roof.boundingBox.max.y - medium.roof.boundingBox.max.y;
  const expected = MACHINES['medium-beans'].height - MACHINES.medium.height;
  assert.ok(Math.abs(taller - expected) < 1e-5, `높이 차이 ${taller}`);
});
