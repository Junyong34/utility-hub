import {
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  TorusGeometry,
} from 'three';

/**
 * 크기 1인 도형 몇 개로 모든 부품을 그린다. 크기는 인스턴스 행렬에서 읽고
 * 모서리와 무늬는 `cargo-shader.ts`가 m 단위로 맞춘다. 그래서 크기가 달라도
 * 모서리와 무늬가 늘어나지 않고 한 번에 그릴 수 있다.
 *
 * face는 면이 향하는 축(0~2)이다. 둥근 도형은 3을 더해 모서리를 둥글리지 않는다.
 */
const ROUND_FACE = 3;

/** position은 상자의 꼭짓점 방향(±1), normal은 둥근 모서리의 방향이다. */
function createBox(steps: number): BufferGeometry {
  const position: number[] = [];
  const normal: number[] = [];
  const face: number[] = [];
  const index: number[] = [];
  const line = [
    ...Array.from({ length: steps + 1 }, (_, i) => [-1, 1 - i / steps]),
    ...Array.from({ length: steps + 1 }, (_, i) => [1, i / steps]),
  ].map(([side, bend]) => ({
    side,
    lean: side * Math.tan((bend * Math.PI) / 4),
  }));

  for (const axis of [0, 1, 2]) {
    const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
    for (const side of [1, -1]) {
      const start = position.length / 3;
      for (const a of line)
        for (const b of line) {
          const corner = [0, 0, 0];
          corner[axis] = side;
          corner[u] = a.side;
          corner[v] = b.side;
          const direction = [0, 0, 0];
          direction[axis] = side;
          direction[u] = a.lean;
          direction[v] = b.lean;
          const length = Math.hypot(...direction);
          position.push(...corner);
          normal.push(...direction.map(value => value / length));
          face.push(axis);
        }
      const count = line.length;
      for (let i = 0; i < count - 1; i++)
        for (let j = 0; j < count - 1; j++) {
          const a = start + i * count + j;
          const quad = [a, a + count, a + 1, a + count, a + count + 1, a + 1];
          index.push(...(side > 0 ? quad : quad.reverse()));
        }
    }
  }
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(position, 3))
    .setAttribute('normal', new Float32BufferAttribute(normal, 3))
    .setAttribute('face', new Float32BufferAttribute(face, 1))
    .setIndex(index);
}

/** 삼각형마다 향하는 축을 정해 무늬가 한 삼각형 안에서 꺾이지 않게 한다. */
function markRound(source: BufferGeometry): BufferGeometry {
  const geometry = source.toNonIndexed();
  source.dispose();
  // 상자의 꼭짓점이 ±1이므로 반지름 0.5인 도형도 두 배로 맞춘다.
  geometry.scale(2, 2, 2);
  const { normal } = geometry.attributes;
  const face = new Float32Array(normal.count);
  for (let start = 0; start < normal.count; start += 3) {
    const facing = [0, 1, 2].map(axis =>
      Math.abs(
        [0, 1, 2].reduce(
          (sum, corner) => sum + normal.getComponent(start + corner, axis),
          0
        )
      )
    );
    face.fill(
      facing.indexOf(Math.max(...facing)) + ROUND_FACE,
      start,
      start + 3
    );
  }
  return geometry.setAttribute('face', new Float32BufferAttribute(face, 1));
}

function createRing(hole: number): BufferGeometry {
  const tube = (1 - hole) / 4;
  return markRound(
    new TorusGeometry(0.5 - tube, tube, 12, 48)
      .rotateX(Math.PI / 2)
      .scale(1, 0.5 / tube, 1)
  );
}

/** form은 `groupCargo`가 정한 도형 이름이다. */
export function createCargoGeometry(form: string): BufferGeometry {
  if (form === 'soft') return createBox(4);
  if (form === 'sharp') return createBox(1);
  if (form === 'round') return markRound(new CylinderGeometry(0.5, 0.5, 1, 40));
  return createRing(Number(form.split(':')[1]));
}
