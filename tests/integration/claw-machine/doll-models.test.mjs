import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { DOLL_IDS } from '../../../modules/tools/claw-machine-game/domain/dolls.ts';

/** 휴대폰에서 인형 12개와 그림자를 함께 그릴 수 있게 정한 한도 */
const MAX_TRIANGLES = 5000;

test('모든 인형에 휴대폰 한도 안의 3D 모델이 하나씩 있다', () => {
  const file = readFileSync(
    new URL(
      '../../../public/models/claw-machine-game/dolls.glb',
      import.meta.url
    )
  );
  const { meshes, accessors } = JSON.parse(
    file.subarray(20, 20 + file.readUInt32LE(12)).toString()
  );

  assert.deepEqual(meshes.map(({ name }) => name).sort(), [...DOLL_IDS].sort());
  for (const { name, primitives } of meshes) {
    assert.equal(primitives.length, 1, name);
    const triangles = accessors[primitives[0].indices].count / 3;
    assert.ok(triangles > 0 && triangles <= MAX_TRIANGLES, name);
  }
});
