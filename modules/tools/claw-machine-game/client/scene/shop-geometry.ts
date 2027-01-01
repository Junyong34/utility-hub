import {
  CylinderGeometry,
  ExtrudeGeometry,
  RepeatWrapping,
  Shape,
  type BufferGeometry,
  type CanvasTexture,
} from 'three';

import { MACHINES } from '../../domain/machines.ts';
import { isMachine } from '../../domain/shop.ts';
import {
  BACK_WALL_Z,
  CEILING_Y,
  COIN_CHANGER_WIDTH,
  FACADE_Z,
  FLOOR_Y,
  SHELF_WIDTH,
  STOP_PLACES,
} from '../game/shop-layout.ts';
import { INK, Parts, TRIM } from './cabinet-geometry.ts';
import { paint } from './machine-themes.ts';

type Triple = readonly [number, number, number];

export const NIGHT = '#2b1f2e';
const ORANGE = '#fb6a26';
const DEEP_ORANGE = '#d94c0c';
const WALL = '#fbeee3';
const PANEL = '#f5dccb';

const SIDES = [-1, 1] as const;

const FIRST = STOP_PLACES[0];
const LAST = STOP_PLACES[STOP_PLACES.length - 1];
/** 양 끝 벽의 안쪽 */
export const ROOM_LEFT = FIRST.x - FIRST.width / 2 - 2.5;
export const ROOM_RIGHT = LAST.x + LAST.width / 2 + 2.5;

/** 가게 앞모습. 문은 가운데 열린 자리에 따로 단다. */
export const FACADE = {
  halfWidth: 19,
  door: { halfWidth: 4.6, top: 9.2 },
  window: { from: 6, to: 17.2, bottom: -2.6, top: 9.2 },
  sign: { y: 13, width: 17, height: 3.19 },
  top: 16.5,
} as const;

/** 위가 둥근 벽판 */
function createArchGeometry(half: number, height: number): BufferGeometry {
  const corner = half * 0.75;
  const shape = new Shape();
  shape.moveTo(-half, 0);
  shape.lineTo(-half, height - corner);
  shape.quadraticCurveTo(-half, height, -half + corner, height);
  shape.lineTo(half - corner, height);
  shape.quadraticCurveTo(half, height, half, height - corner);
  shape.lineTo(half, 0);
  return new ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: false,
    curveSegments: 14,
  });
}

/** 천장에 길게 이어지는 조명과 뒷벽 위에서 벽을 비추는 조명의 높이 */
export const CEILING_LIGHTS = [
  { z: -3.5, width: 0.7 },
  { z: 7, width: 0.7 },
] as const;

/** 벽과 천장, 벽판 */
export function createRoomGeometry(): BufferGeometry {
  const parts = new Parts();
  const width = ROOM_RIGHT - ROOM_LEFT;
  const center = (ROOM_LEFT + ROOM_RIGHT) / 2;
  const height = CEILING_Y - FLOOR_Y;
  const middle = (CEILING_Y + FLOOR_Y) / 2;
  const depth = FACADE_Z - BACK_WALL_Z;
  const deep = (FACADE_Z + BACK_WALL_Z) / 2;
  parts.box([width, height, 0.3], WALL, [center, middle, BACK_WALL_Z - 0.15]);
  // 기계마다 뒤에 그 기계 색의 둥근 벽판을 세워 자리를 나눈다.
  for (const { stop, x, width: stand } of STOP_PLACES)
    parts.add(
      createArchGeometry(stand / 2 + 0.35, CEILING_Y - 2.6 - FLOOR_Y),
      isMachine(stop) ? MACHINES[stop].theme.wall[0] : PANEL,
      [x, FLOOR_Y, BACK_WALL_Z]
    );
  parts.box([width, 0.5, 0.16], TRIM, [
    center,
    FLOOR_Y + 0.25,
    BACK_WALL_Z + 0.3,
  ]);
  parts.box([width, 0.3, depth], '#fffaf5', [center, CEILING_Y + 0.15, deep]);
  for (const x of [ROOM_LEFT, ROOM_RIGHT])
    parts.box([0.3, height, depth], '#f7e6d8', [x, middle, deep]);
  return parts.merge();
}

export function createFacadeGeometry(): BufferGeometry {
  const { halfWidth, door, window, top } = FACADE;
  const parts = new Parts();
  const z = FACADE_Z;
  /** 앞벽을 이루는 한 조각 */
  const slab = (
    [left, right]: readonly [number, number],
    [bottom, up]: readonly [number, number],
    color: string,
    depth = 1.2
  ) =>
    parts.box([right - left, up - bottom, depth], color, [
      (left + right) / 2,
      (bottom + up) / 2,
      z,
    ]);

  slab([-halfWidth, halfWidth], [door.top, top], ORANGE);
  for (const side of SIDES) {
    const span = (from: number, to: number): readonly [number, number] =>
      side > 0 ? [from, to] : [-to, -from];
    slab(span(door.halfWidth, window.from), [FLOOR_Y, door.top], ORANGE);
    slab(span(window.to, halfWidth), [FLOOR_Y, door.top], ORANGE);
    slab(span(window.from, window.to), [FLOOR_Y, window.bottom], DEEP_ORANGE);
    slab(
      span(window.from - 0.2, window.to + 0.2),
      [window.bottom - 0.2, window.bottom + 0.3],
      TRIM,
      1.8
    );
    for (const x of [window.from, window.to])
      slab(span(x - 0.18, x + 0.18), [window.bottom, window.top], TRIM, 1.4);
    slab(
      span(door.halfWidth - 0.1, door.halfWidth + 0.3),
      [FLOOR_Y, door.top],
      TRIM,
      1.4
    );
    // 양옆의 불 꺼진 가게
    parts.box([24, 25, 2], '#3b2c3d', [side * (halfWidth + 12.4), 5, z - 0.6]);
    parts.box([15, 10.5, 0.3], '#4a394b', [
      side * (halfWidth + 10),
      -0.8,
      z + 0.5,
    ]);
    for (let row = 0; row < 9; row += 1)
      parts.box([15, 0.12, 0.1], '#3b2c3d', [
        side * (halfWidth + 10),
        -5.2 + row * 1.15,
        z + 0.7,
      ]);
    parts.box([15.6, 2.2, 0.8], '#54415a', [
      side * (halfWidth + 10),
      6.2,
      z + 0.6,
    ]);
  }
  parts.rounded([halfWidth * 2 + 0.8, 0.9, 2.2], 0.25, TRIM, [0, top, z]);
  // 문과 창 위로 얇게 내민 처마
  parts.rounded([halfWidth * 2 + 0.8, 0.5, 4], 0.15, TRIM, [
    0,
    door.top + 0.55,
    z + 1.7,
  ]);

  // 문 앞 발판과 입간판
  parts.rounded([9.4, 0.12, 4.4], 0.05, '#6d5a66', [0, FLOOR_Y + 0.1, z + 3.4]);
  parts.rounded(
    [4.4, 6, 0.3],
    0.12,
    TRIM,
    [9.4, FLOOR_Y + 3, z + 5],
    [-0.16, 0, 0]
  );
  parts.rounded(
    [3.7, 5.2, 0.3],
    0.08,
    INK,
    [9.4, FLOOR_Y + 3.1, z + 5.1],
    [-0.16, 0, 0]
  );
  return parts.merge();
}

const SHELF_BOTTOM = FLOOR_Y + 1.1;
/** 조작판이 커도 간판이 휴대폰 화면에서 잘리지 않는 높이 */
const SHELF_HEIGHT = 14.5;
const SHELF_INSIDE = SHELF_WIDTH - 0.3;
/** 칸이 커도 인형은 이보다 크거나 앞으로 튀어나오지 않는다. */
const MAX_DOLL = { height: 3.4, depth: 2.8 } as const;

export interface ShelfGrid {
  columns: number;
  rows: number;
}

/** 인형이 가장 크게 들어가는 칸 수를 고른다. */
export function shelfGrid(count: number): ShelfGrid {
  let best: ShelfGrid = { columns: 1, rows: count };
  let bestSize = 0;
  for (let columns = 1; columns <= count; columns += 1) {
    const rows = Math.ceil(count / columns);
    const size = Math.min(SHELF_INSIDE / columns, SHELF_HEIGHT / rows);
    if (size > bestSize) {
      best = { columns, rows };
      bestSize = size;
    }
  }
  return best;
}

/** 줄이 촘촘하면 위 선반이 아래 인형을 가리지 않게 얕게 만든다. */
function shelfDepth(rows: number): number {
  return Math.min(1.9, (SHELF_HEIGHT / rows) * 0.7);
}

/** 한 칸에 들어가는 인형의 최대 크기 */
export function slotRoom({ columns, rows }: ShelfGrid) {
  return {
    width: (SHELF_INSIDE / columns) * 0.92,
    height: Math.min(MAX_DOLL.height, SHELF_HEIGHT / rows - 0.43),
    depth: MAX_DOLL.depth,
  };
}

/** 진열장 칸의 바닥 가운데. 위 칸부터 센다. */
export function shelfSlot({ columns, rows }: ShelfGrid, index: number): Triple {
  const column = index % columns;
  const row = Math.floor(index / columns);
  return [
    (column - (columns - 1) / 2) * (SHELF_INSIDE / columns),
    SHELF_BOTTOM + (rows - 1 - row) * (SHELF_HEIGHT / rows) + 0.1,
    -shelfDepth(rows) + 0.2,
  ];
}

export const SHELF_SIGN_Y = SHELF_BOTTOM + SHELF_HEIGHT + 0.95;

/** 줄마다 위쪽에 켜는 불빛의 자리 */
export function shelfLights({ rows }: ShelfGrid) {
  return Array.from({ length: rows }, (_, row) => ({
    y: SHELF_BOTTOM + (row + 1) * (SHELF_HEIGHT / rows) - 0.12,
    width: SHELF_WIDTH - 0.4,
    z: -shelfDepth(rows) + 0.3,
  }));
}

export function createShelfGeometry({ rows }: ShelfGrid): BufferGeometry {
  const parts = new Parts();
  const middle = SHELF_BOTTOM + SHELF_HEIGHT / 2;
  const depth = shelfDepth(rows);
  const z = -depth / 2;
  parts.box([SHELF_WIDTH, SHELF_HEIGHT, 0.2], '#fff1e2', [0, middle, -depth]);
  for (const side of SIDES)
    parts.rounded([0.24, SHELF_HEIGHT + 0.3, depth], 0.08, TRIM, [
      (side * SHELF_WIDTH) / 2,
      middle,
      z,
    ]);
  for (let row = 0; row <= rows; row += 1)
    parts.rounded([SHELF_WIDTH, 0.14, depth + 0.1], 0.05, TRIM, [
      0,
      SHELF_BOTTOM + row * (SHELF_HEIGHT / rows),
      z,
    ]);
  parts.rounded([SHELF_WIDTH + 0.2, 1.1, depth + 0.2], 0.12, ORANGE, [
    0,
    FLOOR_Y + 0.55,
    z,
  ]);
  parts.rounded([SHELF_WIDTH + 0.2, 1.7, depth + 0.2], 0.25, ORANGE, [
    0,
    SHELF_SIGN_Y,
    z,
  ]);
  return parts.merge();
}

export const CHANGER = { signY: 5.6, coinY: 2.2 } as const;

/** 동전교환기 */
export function createChangerGeometry(): BufferGeometry {
  const parts = new Parts();
  const width = COIN_CHANGER_WIDTH;
  const height = 13;
  parts.rounded([width, height, 4], 0.4, ORANGE, [0, FLOOR_Y + height / 2, -2]);
  parts.add(
    new CylinderGeometry(1.75, 1.75, 0.2, 40),
    TRIM,
    [0, CHANGER.coinY, 0.05],
    { turn: [Math.PI / 2, 0, 0] }
  );
  parts.rounded([2.6, 0.9, 0.2], 0.08, INK, [0, -0.9, 0.05]);
  parts.rounded([3.6, 1.8, 0.3], 0.12, TRIM, [0, -3.4, 0.05]);
  parts.rounded([3, 1.2, 0.3], 0.1, INK, [0, -3.45, 0.12]);
  parts.box([width + 0.1, 0.8, 4.1], DEEP_ORANGE, [0, FLOOR_Y + 0.4, -2]);
  return parts.merge();
}

export function createFloorTexture(): CanvasTexture {
  // 큰 타일의 가는 줄눈과 잔돌 무늬
  const texture = paint(512, 512, context => {
    context.fillStyle = '#f7e9dd';
    context.fillRect(0, 0, 512, 512);
    const colors = ['#efcdb8', '#e8d9d0', '#ffffff', '#f3b795'];
    for (let index = 0; index < 220; index += 1) {
      context.fillStyle = colors[index % colors.length];
      context.beginPath();
      context.ellipse(
        (index * 197) % 512,
        (index * 331 + index * index * 7) % 512,
        2 + (index % 4),
        1.5 + (index % 3),
        index,
        0,
        Math.PI * 2
      );
      context.fill();
    }
    context.strokeStyle = '#ead6c8';
    context.lineWidth = 3;
    context.strokeRect(0, 0, 512, 512);
  });
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/** 가운데가 진하고 가장자리로 갈수록 사라지는 얼룩. 그림자와 불빛에 쓴다. */
export function createSoftSpot(color: string): CanvasTexture {
  return paint(128, 128, context => {
    const spot = context.createRadialGradient(64, 64, 8, 64, 64, 64);
    spot.addColorStop(0, color);
    spot.addColorStop(1, `${color}00`);
    context.fillStyle = spot;
    context.fillRect(0, 0, 128, 128);
  });
}

/** 입간판에 적는 말 */
export function createBoardTexture(lines: readonly string[]): CanvasTexture {
  return paint(384, 540, context => {
    const { fontFamily } = getComputedStyle(document.body);
    context.fillStyle = INK;
    context.fillRect(0, 0, 384, 540);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    lines.forEach((line, index) => {
      context.fillStyle = index === 0 ? '#ffe14d' : '#fff8e7';
      context.font = `700 ${index === 0 ? 76 : 58}px ${fontFamily}`;
      context.fillText(line, 192, 120 + index * 110);
    });
  });
}
