import {
  BoxGeometry,
  BufferAttribute,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Matrix4,
  Euler,
  Shape,
  Vector3,
  Quaternion,
  type BufferGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import type { MachineId, MachineSpec } from '../../domain/machines.ts';
import { floorSlabs } from '../simulation/claw-simulation.ts';

type Triple = readonly [number, number, number];

/** 기계마다 다른 몸통 색과 조금 진한 차양 색 */
export const PAINTS: Readonly<
  Record<MachineId, { body: string; deep: string }>
> = {
  small: { body: '#2f86d1', deep: '#1f6db3' },
  medium: { body: '#f4661a', deep: '#e2540f' },
  large: { body: '#e0548a', deep: '#c43d72' },
  'small-dino': { body: '#1f9e8f', deep: '#157f73' },
  'medium-forest': { body: '#5f9e3a', deep: '#4a812b' },
  'large-dino': { body: '#7a5bc7', deep: '#6246ab' },
};
export const CREAM = '#fff2cd';
const WALL = '#ffe3a8';
const WALL_STRIPE = '#ffd48a';
const FLOOR = '#ffcf7d';
const RAIL = '#8a5a3c';
export const INK = '#2f211a';
const CHUTE = '#5a3420';

/** 유리 안쪽보다 몸통이 이만큼 더 넓다. */
const SKIRT = 0.35;
const FRONT_SKIRT = 0.4;
const BODY_HEIGHT = 5.6;
const ROOF_HEIGHT = 1.55;
const BULB_GAP = 0.57;
const CONSOLE_TILT = 0.2;

/** 화면과 전구, 조작대가 함께 쓰는 기계 겉면의 자리 */
export function cabinetFrame({
  halfWidth,
  halfDepth,
  height,
  chute,
}: MachineSpec) {
  const width = (halfWidth + SKIRT) * 2;
  const depth = (halfDepth + FRONT_SKIRT) * 2;
  const front = depth / 2;
  return {
    width,
    depth,
    front,
    roofTop: height + ROOF_HEIGHT,
    sign: { y: height + ROOF_HEIGHT / 2, z: front, width: 5.6, height: 1.05 },
    stick: { x: -1.95, y: -0.84, z: front + 0.55 },
    slot: { x: -0.55, y: -0.32, z: front + 0.42 },
    dropButton: { x: 2.2, y: -0.76, z: front + 0.52 },
    door: { x: chute.x - 0.2, y: -3.64, z: front + 0.16 },
    consoleTilt: CONSOLE_TILT,
  };
}

/** 색이 다른 부품을 하나로 합쳐 그리기 명령을 한 번으로 줄인다. */
export class Parts {
  private readonly list: BufferGeometry[] = [];

  add(
    geometry: BufferGeometry,
    color: string,
    at: Triple,
    {
      turn = [0, 0, 0],
      scale = [1, 1, 1],
    }: { turn?: Triple; scale?: Triple } = {}
  ) {
    const part = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    part.deleteAttribute('uv');
    part.applyMatrix4(
      new Matrix4().compose(
        new Vector3(...at),
        new Quaternion().setFromEuler(new Euler(...turn)),
        new Vector3(...scale)
      )
    );
    const { count } = part.attributes.position;
    const { r, g, b } = new Color(color);
    const colors = new Float32Array(count * 3);
    for (let index = 0; index < count; index += 1)
      colors.set([r, g, b], index * 3);
    part.setAttribute('color', new BufferAttribute(colors, 3));
    this.list.push(part);
  }

  box(size: Triple, color: string, at: Triple) {
    this.add(new BoxGeometry(...size), color, at);
  }

  rounded(
    size: Triple,
    radius: number,
    color: string,
    at: Triple,
    turn?: Triple
  ) {
    this.add(new RoundedBoxGeometry(...size, 3, radius), color, at, { turn });
  }

  merge(): BufferGeometry {
    const merged = mergeGeometries(this.list);
    this.list.forEach(part => part.dispose());
    return merged;
  }
}

const SIDES = [-1, 1] as const;

/** 받침, 바닥, 뒷벽, 기둥, 조작대. 위에서 볼 때도 남는 부분이다. */
export function createBodyGeometry(machine: MachineSpec): BufferGeometry {
  const { halfWidth, halfDepth, height, chute } = machine;
  const { width, depth, front, stick, door, consoleTilt } =
    cabinetFrame(machine);
  const paint = PAINTS[machine.id];
  const parts = new Parts();
  const bodyY = -BODY_HEIGHT / 2 - 0.15;

  for (const side of SIDES) {
    parts.rounded([SKIRT, BODY_HEIGHT, depth], 0.15, paint.body, [
      side * (width / 2 - SKIRT / 2),
      bodyY,
      0,
    ]);
    parts.rounded([width, BODY_HEIGHT, FRONT_SKIRT], 0.2, paint.body, [
      0,
      bodyY,
      side * (front - FRONT_SKIRT / 2),
    ]);
    // 유리를 받치는 크림색 테두리
    parts.rounded([SKIRT + 0.05, 0.26, depth + 0.1], 0.1, CREAM, [
      side * (width / 2 + 0.05 - SKIRT / 2),
      -0.1,
      0,
    ]);
    parts.rounded([width + 0.1, 0.26, FRONT_SKIRT + 0.05], 0.1, CREAM, [
      0,
      -0.1,
      side * (front + 0.05 - FRONT_SKIRT / 2),
    ]);
  }
  parts.rounded([width - 0.6, 0.4, depth - 0.5], 0.12, INK, [
    0,
    -BODY_HEIGHT - 0.25,
    0,
  ]);

  for (const { half, at } of floorSlabs(machine))
    parts.box([half[0] * 2, half[1] * 2, half[2] * 2], FLOOR, at);
  parts.box([chute.size, 0.05, chute.size], CHUTE, [
    chute.x,
    -chute.depth + 0.03,
    chute.z,
  ]);
  // 출구 안쪽 벽은 어두워야 구멍으로 보인다.
  for (const side of SIDES) {
    parts.box([0.02, chute.depth, chute.size], CHUTE, [
      chute.x + side * (chute.size / 2 - 0.01),
      -chute.depth / 2 - 0.02,
      chute.z,
    ]);
    parts.box([chute.size, chute.depth, 0.02], CHUTE, [
      chute.x,
      -chute.depth / 2 - 0.02,
      chute.z + side * (chute.size / 2 - 0.01),
    ]);
  }

  const stripes = 11;
  const stripe = (halfWidth * 2) / stripes;
  parts.box([halfWidth * 2, height, 0.1], WALL, [
    0,
    height / 2,
    -halfDepth - 0.05,
  ]);
  for (let index = 0; index < stripes; index += 1)
    parts.box([stripe * 0.47, height, 0.02], WALL_STRIPE, [
      -halfWidth + stripe * (index + 0.5),
      height / 2,
      -halfDepth + 0.01,
    ]);
  parts.box([width - 0.3, height, 0.12], paint.body, [
    0,
    height / 2,
    -halfDepth - 0.18,
  ]);
  for (const x of SIDES)
    for (const z of SIDES)
      parts.rounded([0.3, height + 0.1, 0.3], 0.09, CREAM, [
        x * (halfWidth + 0.13),
        height / 2,
        z * (halfDepth + 0.18),
      ]);

  // 조작대. 막대와 투입구, 내리기 버튼은 움직여야 해서 따로 그린다.
  const deck = (x: number, y: number, z = 0): Triple => [x, y, front + 0.5 + z];
  const tilted: Triple = [consoleTilt, 0, 0];
  parts.rounded([6.6, 0.5, 1.9], 0.2, CREAM, deck(0, -1.15), tilted);
  parts.add(
    new CylinderGeometry(0.5, 0.56, 0.2, 32),
    INK,
    deck(stick.x, -0.84),
    { turn: tilted }
  );
  for (const [x, radius] of [
    [0.45, 0.26],
    [1.15, 0.26],
    [2.2, 0.52],
  ])
    parts.add(
      new CylinderGeometry(radius + 0.1, radius + 0.12, 0.14, 32),
      '#f3d997',
      deck(x, -0.86),
      { turn: tilted }
    );
  for (const x of [0.45, 1.15])
    parts.add(
      new CylinderGeometry(0.26, 0.26, 0.24, 28),
      INK,
      deck(x, -0.76, 0.02),
      {
        turn: tilted,
      }
    );

  // 인형이 나오는 문
  parts.rounded([2.8, 2, 0.2], 0.09, CREAM, [
    door.x,
    door.y + 0.04,
    front - 0.02,
  ]);
  parts.rounded([2.4, 1.58, 0.2], 0.09, INK, [door.x, door.y, front + 0.06]);
  return parts.merge();
}

export function createAwningFlap(): ExtrudeGeometry {
  const shape = new Shape();
  shape.moveTo(-0.3, 0);
  shape.lineTo(0.3, 0);
  shape.lineTo(0.3, -0.62);
  shape.absarc(0, -0.62, 0.3, 0, Math.PI, true);
  shape.lineTo(-0.3, 0);
  return new ExtrudeGeometry(shape, {
    depth: 0.06,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    bevelSegments: 1,
    curveSegments: 10,
  });
}

/** 지붕, 간판 테두리, 차양, 집게 레일. 위에서 볼 때는 숨긴다. */
export function createRoofGeometry(machine: MachineSpec): BufferGeometry {
  const { halfWidth, halfDepth, height } = machine;
  const { width, depth, front, sign } = cabinetFrame(machine);
  const paint = PAINTS[machine.id];
  const parts = new Parts();
  parts.rounded([width, ROOF_HEIGHT, depth], 0.25, paint.body, [
    0,
    height + ROOF_HEIGHT / 2,
    0,
  ]);
  parts.rounded([width + 0.1, 0.26, depth + 0.1], 0.1, CREAM, [0, height, 0]);
  parts.rounded([sign.width, sign.height, 0.14], 0.06, CREAM, [
    0,
    sign.y,
    sign.z,
  ]);
  for (const side of SIDES)
    parts.box([0.16, 0.14, halfDepth * 2], RAIL, [
      side * (halfWidth - 0.15),
      height - 0.3,
      0,
    ]);

  const flap = createAwningFlap();
  const frontCount = 15;
  const frontWidth = width / frontCount;
  for (let index = 0; index < frontCount; index += 1)
    parts.add(
      flap,
      index % 2 ? CREAM : paint.deep,
      [-width / 2 + frontWidth * (index + 0.5), height - 0.08, front + 0.02],
      { turn: [-0.16, 0, 0], scale: [frontWidth / 0.605, 0.85, 1] }
    );
  const sideCount = 10;
  const sideWidth = (depth - 0.2) / sideCount;
  for (const side of SIDES)
    for (let index = 0; index < sideCount; index += 1)
      parts.add(
        flap,
        index % 2 ? CREAM : paint.deep,
        [
          side * (width / 2 + 0.04),
          height - 0.08,
          front - 0.2 - sideWidth * (index + 0.5),
        ],
        {
          turn: [0, (side * Math.PI) / 2, 0],
          scale: [sideWidth / 0.605, 0.85, 1],
        }
      );
  return parts.merge();
}

/** 전구는 왼쪽부터 차례로 켠다. 지붕 것은 지붕과 함께 숨긴다. */
export function bulbPositions(machine: MachineSpec): {
  body: Triple[];
  roof: Triple[];
} {
  const { width, depth, front, roofTop } = cabinetFrame(machine);
  const count = Math.round((width - 0.7) / BULB_GAP);
  const row = Array.from(
    { length: count + 1 },
    (_, index) => -width / 2 + 0.38 + (index * (width - 0.76)) / count
  );
  const sideCount = Math.round((depth - 1.2) / 0.6);
  const sides = SIDES.flatMap(side =>
    Array.from(
      { length: sideCount + 1 },
      (_, index): Triple => [
        side * (width / 2 + 0.03),
        -0.45,
        front - 0.6 - (index * (depth - 1.2)) / sideCount,
      ]
    )
  );
  return {
    body: [...row.map((x): Triple => [x, -0.45, front + 0.03]), ...sides],
    roof: row.map((x): Triple => [x, roofTop - 0.13, front + 0.03]),
  };
}
