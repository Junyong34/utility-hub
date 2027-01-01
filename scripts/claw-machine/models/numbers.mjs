import {
  DIGITS,
  DIGIT_KEYS,
} from '../../../modules/tools/claw-machine-game/public.ts';
import { addBlush, addEyes, addMouth } from './friends.mjs';
import { Model, rbox } from './sdf.mjs';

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
};
const WIDTH = 0.44;
const HEIGHT = 0.43;
const BOTTOM = 0.235;

/** 획이 지나가는 칸. 열은 -1부터 1, 층은 0부터 4까지다. */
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
        const cell = [Math.round(x / WIDTH), Math.round((y - BOTTOM) / HEIGHT)];
        cells.set(cell.join(), cell);
      }
  return [...cells.values()];
}

/** 폭신한 블록을 숫자 모양으로 이어 붙이고 얼굴을 하나 단다. */
function number(key) {
  const m = new Model();
  for (const [column, row] of findCells(DIGITS[key]))
    m.u(
      rbox(
        [column * WIDTH, BOTTOM + row * HEIGHT, 0],
        [WIDTH / 2 + 0.008, HEIGHT / 2 + 0.008, 0.27],
        0.085
      ),
      0.03,
      (column + row) % 2 ? 1 : 0
    );
  // 4는 위가 갈라져 있어 가운데 층에, 나머지는 맨 위층에 얼굴이 있다.
  const y = BOTTOM + (key === 4 ? 2 : 4) * HEIGHT;
  const reach = key === 1 ? 0.1 : 0.2;
  addEyes(m, reach, y + 0.05, key === 1 ? 0.05 : 0.062);
  if (key !== 1) addBlush(m, 0.37, y - 0.06, 0.06);
  addMouth(m, y - 0.06, 0.055, 2);
  return {
    model: m,
    palette: [...BLOCKS[key], EYE],
    min: [-0.78, -0.1, -0.4],
    max: [0.78, 2.3, 0.4],
    triangles: 1900,
  };
}

export const numbers = Object.fromEntries(
  DIGIT_KEYS.map(key => [`number-${key}`, () => number(key)])
);
