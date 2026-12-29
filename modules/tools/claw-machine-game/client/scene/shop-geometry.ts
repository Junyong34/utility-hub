import {
  CanvasTexture,
  CylinderGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  type BufferGeometry,
} from 'three';

import {
  BACK_WALL_Z,
  CEILING_Y,
  COIN_CHANGER_WIDTH,
  FACADE_Z,
  FLOOR_Y,
  SHELF_WIDTH,
  STOP_PLACES,
} from '../game/shop-layout.ts';
import { CREAM, INK, Parts, createAwningFlap } from './cabinet-geometry.ts';

type Triple = readonly [number, number, number];

export const NIGHT = '#2b1f2e';
const ORANGE = '#f4661a';
const DEEP_ORANGE = '#e2540f';
const WALL = '#ffdf9f';
const WALL_STRIPE = '#ffd488';
const WOOD = '#a8693d';
const WOOD_DARK = '#7a4826';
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

/** 벽과 천장, 걸레받이 */
export function createRoomGeometry(): BufferGeometry {
  const parts = new Parts();
  const width = ROOM_RIGHT - ROOM_LEFT;
  const center = (ROOM_LEFT + ROOM_RIGHT) / 2;
  const height = CEILING_Y - FLOOR_Y;
  const middle = (CEILING_Y + FLOOR_Y) / 2;
  const depth = FACADE_Z - BACK_WALL_Z;
  const deep = (FACADE_Z + BACK_WALL_Z) / 2;
  parts.box([width, height, 0.3], WALL, [center, middle, BACK_WALL_Z - 0.15]);
  for (let x = ROOM_LEFT + 1.2; x < ROOM_RIGHT; x += 2.4)
    parts.box([1.1, height, 0.02], WALL_STRIPE, [
      x,
      middle,
      BACK_WALL_Z + 0.01,
    ]);
  parts.box([width, 1, 0.2], ORANGE, [
    center,
    FLOOR_Y + 0.5,
    BACK_WALL_Z + 0.1,
  ]);
  parts.box([width, 0.5, 0.4], CREAM, [
    center,
    CEILING_Y - 0.25,
    BACK_WALL_Z + 0.2,
  ]);
  parts.box([width, 0.3, depth], '#fff3d9', [center, CEILING_Y + 0.15, deep]);
  for (const x of [ROOM_LEFT, ROOM_RIGHT]) {
    parts.box([0.3, height, depth], '#fff1cf', [x, middle, deep]);
    parts.box([0.5, 1, depth], ORANGE, [x, FLOOR_Y + 0.5, deep]);
  }
  return parts.merge();
}

export function createFacadeGeometry(): BufferGeometry {
  const { halfWidth, door, window, sign, top } = FACADE;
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
      CREAM,
      1.8
    );
    for (const x of [window.from, window.to])
      slab(span(x - 0.18, x + 0.18), [window.bottom, window.top], CREAM, 1.4);
    slab(
      span(door.halfWidth - 0.1, door.halfWidth + 0.3),
      [FLOOR_Y, door.top],
      CREAM,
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
  parts.rounded([halfWidth * 2 + 0.8, 0.9, 2.2], 0.25, CREAM, [0, top, z]);
  parts.rounded([sign.width + 0.7, sign.height + 0.7, 0.5], 0.2, CREAM, [
    0,
    sign.y,
    z + 0.7,
  ]);

  const flap = createAwningFlap();
  const count = 27;
  const flapWidth = (halfWidth * 2) / count;
  for (let index = 0; index < count; index += 1) {
    const color = index % 2 ? CREAM : DEEP_ORANGE;
    const x = -halfWidth + flapWidth * (index + 0.5);
    // 비스듬히 내려오는 천과 그 끝의 물결
    parts.add(flap, color, [x, door.top + 1.5, z + 0.7], {
      turn: [-0.95, 0, 0],
      scale: [flapWidth / 0.605, 3, 1],
    });
  }

  // 문 앞 발판과 입간판
  parts.rounded([9.4, 0.12, 4.4], 0.05, '#8c3f1c', [0, FLOOR_Y + 0.1, z + 3.4]);
  parts.rounded(
    [4.4, 6, 0.3],
    0.12,
    WOOD,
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

export const SHELF_COLUMNS = 2;
export const SHELF_ROWS = 4;
const SHELF_ROW_HEIGHT = 3.35;
const SHELF_BOTTOM = FLOOR_Y + 1.1;
const SHELF_DEPTH = 3.4;

/** 진열장 칸의 바닥 가운데. 위 칸부터 센다. */
export function shelfSlot(index: number): Triple {
  const column = index % SHELF_COLUMNS;
  const row = Math.floor(index / SHELF_COLUMNS);
  return [
    (column - (SHELF_COLUMNS - 1) / 2) * (SHELF_WIDTH / 2 - 0.2),
    SHELF_BOTTOM + (SHELF_ROWS - 1 - row) * SHELF_ROW_HEIGHT + 0.12,
    -SHELF_DEPTH / 2 + 0.2,
  ];
}

export const SHELF_SIGN_Y = SHELF_BOTTOM + SHELF_ROWS * SHELF_ROW_HEIGHT + 0.95;

export function createShelfGeometry(): BufferGeometry {
  const parts = new Parts();
  const height = SHELF_ROWS * SHELF_ROW_HEIGHT;
  const middle = SHELF_BOTTOM + height / 2;
  const z = -SHELF_DEPTH / 2;
  parts.box([SHELF_WIDTH, height, 0.2], '#fff0cf', [0, middle, -SHELF_DEPTH]);
  for (const x of [-SHELF_WIDTH / 2, 0, SHELF_WIDTH / 2])
    parts.rounded([0.3, height + 0.3, SHELF_DEPTH], 0.08, WOOD, [x, middle, z]);
  for (let row = 0; row <= SHELF_ROWS; row += 1)
    parts.rounded([SHELF_WIDTH + 0.3, 0.26, SHELF_DEPTH + 0.1], 0.08, WOOD, [
      0,
      SHELF_BOTTOM + row * SHELF_ROW_HEIGHT,
      z,
    ]);
  parts.box([SHELF_WIDTH, 1.1, SHELF_DEPTH], WOOD_DARK, [0, FLOOR_Y + 0.55, z]);
  parts.rounded([SHELF_WIDTH + 0.4, 1.7, 1], 0.25, ORANGE, [
    0,
    SHELF_SIGN_Y,
    -0.6,
  ]);
  return parts.merge();
}

export const CHANGER = { signY: 5.6, coinY: 2.2 } as const;

/** 동전교환기 */
export function createChangerGeometry(): BufferGeometry {
  const parts = new Parts();
  const width = COIN_CHANGER_WIDTH;
  const height = 13;
  parts.rounded([width, height, 4], 0.4, '#ffc12e', [
    0,
    FLOOR_Y + height / 2,
    -2,
  ]);
  parts.rounded([width - 0.8, 1.8, 0.3], 0.12, CREAM, [0, CHANGER.signY, 0.05]);
  parts.add(
    new CylinderGeometry(1.75, 1.75, 0.2, 40),
    CREAM,
    [0, CHANGER.coinY, 0.05],
    { turn: [Math.PI / 2, 0, 0] }
  );
  parts.rounded([2.6, 0.9, 0.2], 0.08, INK, [0, -0.9, 0.05]);
  parts.rounded([3.6, 1.8, 0.3], 0.12, CREAM, [0, -3.4, 0.05]);
  parts.rounded([3, 1.2, 0.3], 0.1, INK, [0, -3.45, 0.12]);
  parts.box([width + 0.1, 0.8, 4.1], '#d98f0c', [0, FLOOR_Y + 0.4, -2]);
  return parts.merge();
}

function paint(
  width: number,
  height: number,
  draw: (context: CanvasRenderingContext2D) => void
): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (context) draw(context);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export function createFloorTexture(): CanvasTexture {
  const texture = paint(128, 128, context => {
    context.fillStyle = '#ffedc9';
    context.fillRect(0, 0, 128, 128);
    context.fillStyle = '#f7c290';
    context.fillRect(0, 0, 64, 64);
    context.fillRect(64, 64, 64, 64);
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
    context.fillStyle = '#2f211a';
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
