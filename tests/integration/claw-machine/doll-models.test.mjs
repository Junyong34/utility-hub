import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import {
  DOLL_IDS,
  MACHINES,
} from '../../../modules/tools/claw-machine-game/public.ts';

/** 인형 하나와, 가득 채운 기계 한 대의 한도 */
const MAX_TRIANGLES = 5000;
const MAX_MACHINE_TRIANGLES = 135_000;
/** 서버가 이 파일을 압축하지 않아 받는 크기가 그대로 이만큼이다. */
const MAX_BYTES = 1_500_000;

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

  assert.ok(file.length <= MAX_BYTES, `${file.length}바이트`);
  assert.deepEqual(meshes.map(({ name }) => name).sort(), [...DOLL_IDS].sort());
  const triangleCounts = new Map();
  for (const { name, primitives } of meshes) {
    assert.equal(primitives.length, 1, name);
    const triangles = accessors[primitives[0].indices].count / 3;
    assert.ok(triangles > 0 && triangles <= MAX_TRIANGLES, name);
    triangleCounts.set(name, triangles);
  }
  for (const { id, dollIds, dollCounts } of Object.values(MACHINES)) {
    const average =
      dollIds.reduce((sum, dollId) => sum + triangleCounts.get(dollId), 0) /
      dollIds.length;
    assert.ok(average * Math.max(...dollCounts) <= MAX_MACHINE_TRIANGLES, id);
  }
});
