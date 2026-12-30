import {
  BoxGeometry,
  BufferAttribute,
  Color,
  CylinderGeometry,
  Matrix4,
  Euler,
  Vector3,
  Quaternion,
  type BufferGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import type { MachineSpec } from '../../domain/machines.ts';
import { floorSlabs } from '../simulation/claw-simulation.ts';
import { THEMES } from './machine-themes.ts';

type Triple = readonly [number, number, number];

export const TRIM = '#fdf8f3';
export const INK = '#2b2430';
const RAIL = '#b9b4bd';
const CHUTE = '#3d3342';

/** 유리 안쪽보다 몸통이 이만큼 더 넓다. */
const SKIRT = 0.35;
const FRONT_SKIRT = 0.4;
const BODY_HEIGHT = 5.6;
const ROOF_HEIGHT = 1.55;
/** 불빛 띠의 굵기 */
const STRIP = 0.1;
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
    sign: { y: height + ROOF_HEIGHT / 2, z: front, width: 6.4, height: 1.2 },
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
  const paint = THEMES[machine.id];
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
    // 유리를 받치는 흰 테두리
    parts.rounded([SKIRT + 0.05, 0.26, depth + 0.1], 0.1, TRIM, [
      side * (width / 2 + 0.05 - SKIRT / 2),
      -0.1,
      0,
    ]);
    parts.rounded([width + 0.1, 0.26, FRONT_SKIRT + 0.05], 0.1, TRIM, [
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
    parts.box([half[0] * 2, half[1] * 2, half[2] * 2], paint.floor, at);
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

  parts.box([width - 0.3, height, 0.12], paint.body, [
    0,
    height / 2,
    -halfDepth - 0.18,
  ]);
  for (const x of SIDES)
    for (const z of SIDES)
      parts.rounded([0.3, height + 0.1, 0.3], 0.09, TRIM, [
        x * (halfWidth + 0.13),
        height / 2,
        z * (halfDepth + 0.18),
      ]);

  // 조작대. 막대와 투입구, 내리기 버튼은 움직여야 해서 따로 그린다.
  const deck = (x: number, y: number, z = 0): Triple => [x, y, front + 0.5 + z];
  const tilted: Triple = [consoleTilt, 0, 0];
  parts.rounded([6.6, 0.5, 1.9], 0.2, TRIM, deck(0, -1.15), tilted);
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
      '#e9e2ea',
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
  parts.rounded([2.8, 2, 0.2], 0.09, TRIM, [
    door.x,
    door.y + 0.04,
    front - 0.02,
  ]);
  parts.rounded([2.4, 1.58, 0.2], 0.09, INK, [door.x, door.y, front + 0.06]);
  return parts.merge();
}

/** 지붕과 집게 레일. 위에서 볼 때는 숨긴다. */
export function createRoofGeometry(machine: MachineSpec): BufferGeometry {
  const { halfWidth, halfDepth, height } = machine;
  const { width, depth } = cabinetFrame(machine);
  const paint = THEMES[machine.id];
  const parts = new Parts();
  parts.rounded([width, ROOF_HEIGHT, depth], 0.3, paint.body, [
    0,
    height + ROOF_HEIGHT / 2,
    0,
  ]);
  parts.rounded([width - 0.5, 0.2, depth - 0.4], 0.08, TRIM, [
    0,
    height - 0.05,
    0,
  ]);
  for (const side of SIDES)
    parts.box([0.16, 0.14, halfDepth * 2], RAIL, [
      side * (halfWidth - 0.15),
      height - 0.3,
      0,
    ]);
  return parts.merge();
}

interface Strip {
  size: Triple;
  at: Triple;
}

/** 유리 앞면과 받침을 따라 이어지는 불빛 띠. 지붕 것은 지붕과 함께 숨긴다. */
export function lightStrips(machine: MachineSpec): {
  body: Strip[];
  roof: Strip[];
} {
  const { halfWidth, halfDepth, height } = machine;
  const { width, depth, front } = cabinetFrame(machine);
  const post = { x: halfWidth + 0.13, z: halfDepth + 0.33 };
  return {
    body: [
      ...SIDES.map(side => ({
        size: [STRIP, height - 0.2, STRIP] as const,
        at: [side * post.x, height / 2, post.z] as const,
      })),
      {
        size: [width - 0.5, STRIP, STRIP],
        at: [0, -0.42, front],
      },
      ...SIDES.map(side => ({
        size: [STRIP, STRIP, depth - 0.5] as const,
        at: [side * (width / 2), -0.42, 0] as const,
      })),
    ],
    roof: [
      {
        size: [width - 0.6, STRIP, STRIP],
        at: [0, height + 0.12, front],
      },
      {
        size: [width - 0.6, STRIP, STRIP],
        at: [0, height + ROOF_HEIGHT - 0.12, front],
      },
    ],
  };
}

export function createStripGeometry(strips: readonly Strip[]): BufferGeometry {
  const parts = new Parts();
  for (const { size, at } of strips) parts.box(size, '#ffffff', at);
  return parts.merge();
}

/** 앞을 보는 불빛 띠마다 번지는 빛을 붙일 자리 */
export function stripHalos(strips: readonly Strip[]) {
  return strips
    .filter(({ size }) => size[2] < 1)
    .map(({ size, at }) => {
      const isTall = size[1] > size[0];
      return {
        length: isTall ? size[1] : size[0],
        turn: isTall ? Math.PI / 2 : 0,
        at: [at[0], at[1], at[2] + STRIP] as const,
      };
    });
}
