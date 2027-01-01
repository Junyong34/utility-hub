import {
  DIGITS,
  DIGIT_KEYS,
  ROUND_DIGITS,
  STROKE_RADIUS,
} from '../../../modules/tools/claw-machine-game/public.ts';
import { addBlush, addEyes, addMouth } from './friends.mjs';
import { smooth } from './letters.mjs';
import { Model, cone, ell, rbox } from './sdf.mjs';

const EYE = '#2a1a14';
/** 블록의 밝은 색과 진한 색. 번갈아 칠해 블록을 이어 붙인 것처럼 보인다. */
const BLOCKS = {
  0: ['#ffd55c', '#f8bf35'],
  1: ['#3cc4b3', '#25ab9b'],
  2: ['#ff94b8', '#f4789f'],
  3: ['#5a9cf2', '#4184e0'],
  4: ['#a687ea', '#8f6dd9'],
  5: ['#ffa354', '#f58a35'],
  6: ['#7dcb62', '#62b347'],
  7: ['#f76f66', '#e5564e'],
  8: ['#6fd0f2', '#4dbbe2'],
  9: ['#d9a066', '#c5884c'],
  10: ['#ff8fd0', '#ec6fb9'],
};
/** 10에서 앞의 1은 색을 달리해 0과 나뉘어 보이게 한다. */
const TEN_ONE = ['#8a63d8', '#744cc4'];
const WIDTH = 0.44;
const HEIGHT = 0.43;
const BOTTOM = 0.235;

/** 획이 지나가는 블록의 가운데. 가로는 획이 시작한 곳부터 한 칸씩 잰다. */
function findCells(strokes) {
  const cells = new Map();
  for (const { points } of strokes)
    for (let i = 1; i < points.length; i += 1)
      for (let part = 0; part <= 8; part += 1) {
        const [x, y] = [0, 1].map(
          axis =>
            points[i - 1][axis] +
            ((points[i][axis] - points[i - 1][axis]) * part) / 8
        );
        const start = points[0][0];
        const column = Math.round((x - start) / WIDTH);
        const row = Math.round((y - BOTTOM) / HEIGHT);
        const center = start + column * WIDTH;
        cells.set(`${center.toFixed(2)},${row}`, { center, row });
      }
  return [...cells.values()];
}

/** 폭신한 블록을 숫자 모양으로 이어 붙이고 얼굴을 하나 단다. */
function number(key) {
  const m = new Model();
  for (const { center, row } of findCells(DIGITS[key]))
    m.u(
      rbox(
        [center, BOTTOM + row * HEIGHT, 0],
        [WIDTH / 2 + 0.008, HEIGHT / 2 + 0.008, 0.27],
        0.085
      ),
      0.03,
      ((Math.round(center / WIDTH + 4) + row) % 2 ? 1 : 0) +
        (key === 10 && center < -0.5 ? 3 : 0)
    );
  // 10은 1과 0이 떨어지지 않게 가는 고리 둘로 잇는다.
  if (key === 10)
    for (const row of [1, 3])
      m.u(
        rbox([-0.46, BOTTOM + row * HEIGHT, 0], [0.16, 0.1, 0.12], 0.05),
        0.03,
        1
      );
  // 4는 위가 갈라져 있어 가운데 층에, 나머지는 맨 위층에 얼굴이 있다.
  const y = BOTTOM + (key === 4 ? 2 : 4) * HEIGHT;
  const face = key === 10 ? 0.3 : 0;
  const reach = key === 1 ? 0.1 : 0.2;
  addEyes(m, reach, y + 0.05, key === 1 ? 0.05 : 0.062, face);
  if (key !== 1) addBlush(m, 0.37, y - 0.06, 0.06, face);
  addMouth(m, y - 0.06, 0.055, 2, 0.013, face);
  return {
    model: m,
    palette: [...BLOCKS[key], EYE, ...TEN_ONE],
    min: [-1.05, -0.1, -0.4],
    max: [1.05, 2.3, 0.4],
    triangles: key === 10 ? 2000 : 1700,
  };
}

const CREAM = '#fff3de';
/** 얼굴과 귀의 자리, 발이 놓이는 가로 위치. 얼굴은 획이 넓게 놓인 곳에 단다. */
const PLUSH = {
  0: { color: '#f7a8b8', face: [0, 1.66], ears: [0, 1.72], foot: 0 },
  1: { color: '#f9c74f', face: [0, 1.42], ears: [0, 1.7], foot: 0 },
  2: { color: '#8ecae6', face: [0.02, 1.64], ears: [0.02, 1.72], foot: 0 },
  3: { color: '#b5d99c', face: [0, 1.64], ears: [0, 1.72], foot: 0 },
  4: { color: '#f4a261', face: [0.03, 0.74], ears: [-0.16, 1.7], foot: 0.26 },
  5: { color: '#c3a6e8', face: [0, 1.66], ears: [0, 1.72], foot: 0 },
  6: { color: '#7fcdbb', face: [0, 1.08], ears: [0.16, 1.7], foot: 0 },
  7: { color: '#f28482', face: [0, 1.66], ears: [0, 1.72], foot: -0.06 },
  8: { color: '#9db4f0', face: [0, 1.64], ears: [0, 1.72], foot: 0 },
  9: { color: '#e6b87d', face: [0, 1.64], ears: [0, 1.72], foot: -0.2 },
  10: { color: '#f5a3d0', face: [0.27, 1.64], ears: [0.27, 1.72], foot: 0.27 },
};
const PLUSH_RADIUS = STROKE_RADIUS + 0.025;

/** 곰돌이 귀와 발이 달린 둥근 숫자 */
function plush(key) {
  const { color, face, ears, foot } = PLUSH[key];
  const m = new Model();
  for (const { points, isCurved } of ROUND_DIGITS[key]) {
    const path = isCurved ? smooth(points) : points;
    for (let i = 1; i < path.length; i += 1)
      m.u(
        cone([...path[i - 1], 0], [...path[i], 0], PLUSH_RADIUS, PLUSH_RADIUS),
        0.04
      );
  }
  for (const side of [1, -1]) {
    const x = ears[0] + side * 0.21;
    m.u(ell([x, ears[1] + 0.2, 0], [0.15, 0.16, 0.11]), 0.05);
    m.u(ell([x, ears[1] + 0.2, 0.09], [0.085, 0.09, 0.05]), 0.01, 1);
    m.u(ell([foot + side * 0.19, 0.13, 0.24], [0.15, 0.13, 0.15]), 0.03, 1);
  }
  const [x, y] = face;
  const isNarrow = key === 1;
  addEyes(m, isNarrow ? 0.1 : 0.15, y + 0.03, 0.055, x);
  if (!isNarrow) addBlush(m, 0.27, y - 0.06, 0.055, x);
  addMouth(m, y - 0.06, 0.05, 2, 0.013, x);
  return {
    model: m,
    palette: [color, CREAM, EYE],
    min: [-1.25, -0.1, -0.42],
    max: [1.05, 2.25, 0.5],
    triangles: 1900,
  };
}

export const numbers = Object.fromEntries(
  DIGIT_KEYS.flatMap(key => [
    [`number-${key}`, () => number(key)],
    [`plush-${key}`, () => plush(key)],
  ])
);
