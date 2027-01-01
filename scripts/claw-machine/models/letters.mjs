import {
  ALPHABET,
  HANGUL_KEYS,
  STROKE_RADIUS,
} from '../../../modules/tools/claw-machine-game/public.ts';
import { Model, cone, rbox } from './sdf.mjs';

const EYE_WHITE = '#ffffff';
const CANDY = [
  '#f2566f',
  '#ff9a3d',
  '#f7c62f',
  '#43b86b',
  '#3a9be8',
  '#8b6be0',
];

/** 점 사이를 네 토막으로 나눠 둥글게 잇는다. */
export function smooth(points) {
  const at = index => points[Math.min(points.length - 1, Math.max(0, index))];
  const isClosed =
    Math.hypot(
      points[0][0] - points.at(-1)[0],
      points[0][1] - points.at(-1)[1]
    ) < 0.01;
  const pick = index =>
    isClosed
      ? points[(index + points.length - 1) % (points.length - 1)]
      : at(index);
  const result = [];
  for (let index = 0; index < points.length - 1; index += 1)
    for (let part = 0; part < 4; part += 1) {
      const t = part / 4;
      const [a, b, c, d] = [-1, 0, 1, 2].map(step => pick(index + step));
      result.push(
        [0, 1].map(
          axis =>
            0.5 *
            (2 * b[axis] +
              (c[axis] - a[axis]) * t +
              (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * t * t +
              (3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * t ** 3)
        )
      );
    }
  return [...result, points.at(-1)];
}

/** 풍선 같은 알파벳 */
function alphabet(strokes, index) {
  const m = new Model();
  for (const { points, isCurved } of strokes) {
    const path = isCurved ? smooth(points) : points;
    for (let i = 1; i < path.length; i += 1)
      m.u(
        cone(
          [...path[i - 1], 0],
          [...path[i], 0],
          STROKE_RADIUS,
          STROKE_RADIUS
        ),
        0.03
      );
  }
  return {
    model: m,
    palette: [CANDY[index % CANDY.length]],
    min: [-1.2, -0.08, -0.36],
    max: [1.2, 2.02, 0.36],
    triangles: 1000,
  };
}

const circle = (x, y, radius) =>
  Array.from({ length: 17 }, (_, index) => {
    const angle = (index * Math.PI) / 8;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
  });

/** 글자의 왼쪽에 놓는 첫소리. 면의 가운데가 원점이고 끝이 1이다. */
const CONSONANTS = {
  ga: [
    [
      [-0.72, 0.5],
      [0.02, 0.5],
      [-0.06, -0.05],
      [-0.58, -0.6],
    ],
  ],
  na: [
    [
      [-0.66, 0.6],
      [-0.66, -0.42],
      [0.1, -0.42],
    ],
  ],
  da: [
    [
      [0.04, 0.55],
      [-0.66, 0.55],
      [-0.66, -0.42],
      [0.1, -0.42],
    ],
  ],
  ra: [
    [
      [-0.68, 0.62],
      [0.02, 0.62],
      [0.02, 0.1],
      [-0.66, 0.1],
      [-0.66, -0.45],
      [0.1, -0.45],
    ],
  ],
  ma: [
    [
      [-0.68, 0.52],
      [0, 0.52],
      [0, -0.42],
      [-0.68, -0.42],
      [-0.68, 0.52],
    ],
  ],
  ba: [
    [
      [-0.68, 0.62],
      [-0.68, -0.45],
      [0, -0.45],
      [0, 0.62],
    ],
    [
      [-0.68, 0.12],
      [0, 0.12],
    ],
  ],
  sa: [
    [
      [-0.32, 0.6],
      [-0.38, 0.1],
      [-0.76, -0.5],
    ],
    [
      [-0.36, 0.12],
      [0.06, -0.48],
    ],
  ],
  aa: [circle(-0.34, 0.05, 0.39)],
  ja: [
    [
      [-0.74, 0.52],
      [0.04, 0.52],
    ],
    [
      [-0.34, 0.5],
      [-0.4, 0.08],
      [-0.76, -0.5],
    ],
    [
      [-0.37, 0.08],
      [0.06, -0.48],
    ],
  ],
  cha: [
    [
      [-0.5, 0.8],
      [-0.18, 0.8],
    ],
    [
      [-0.74, 0.42],
      [0.04, 0.42],
    ],
    [
      [-0.34, 0.4],
      [-0.4, 0.02],
      [-0.76, -0.55],
    ],
    [
      [-0.37, 0.02],
      [0.06, -0.53],
    ],
  ],
  ka: [
    [
      [-0.72, 0.55],
      [0.02, 0.55],
      [-0.06, 0],
      [-0.58, -0.6],
    ],
    [
      [-0.7, 0.06],
      [-0.04, 0.06],
    ],
  ],
  ta: [
    [
      [0.04, 0.6],
      [-0.66, 0.6],
      [-0.66, -0.45],
      [0.1, -0.45],
    ],
    [
      [-0.66, 0.08],
      [0.02, 0.08],
    ],
  ],
  pa: [
    [
      [-0.74, 0.55],
      [0.06, 0.55],
    ],
    [
      [-0.74, -0.42],
      [0.08, -0.42],
    ],
    [
      [-0.52, 0.55],
      [-0.52, -0.42],
    ],
    [
      [-0.16, 0.55],
      [-0.16, -0.42],
    ],
  ],
  ha: [
    [
      [-0.5, 0.82],
      [-0.18, 0.82],
    ],
    [
      [-0.74, 0.5],
      [0.06, 0.5],
    ],
    circle(-0.34, -0.12, 0.29),
  ],
};
const VOWEL_A = [
  [
    [0.4, 0.84],
    [0.4, -0.84],
  ],
  [
    [0.4, 0.06],
    [0.76, 0.06],
  ],
];

function distanceToStrokes(strokes, x, y) {
  let nearest = 9;
  for (const points of strokes)
    for (let i = 1; i < points.length; i += 1) {
      const [ax, ay] = points[i - 1];
      const [bx, by] = [points[i][0] - ax, points[i][1] - ay];
      const t = Math.min(
        1,
        Math.max(0, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by))
      );
      nearest = Math.min(nearest, Math.hypot(x - ax - bx * t, y - ay - by * t));
    }
  return nearest;
}

export const CUBE_HALF = 0.76;
const CUBE_COLORS = ['#f2647c', '#3fae78', '#4a97e6', '#f59a34', '#8a72dd'];

/** 여섯 면에 같은 글자를 새긴 폭신한 정육면체 */
function hangul(key, index) {
  const strokes = [...CONSONANTS[key], ...VOWEL_A];
  const m = new Model();
  m.u(rbox([0, CUBE_HALF, 0], [CUBE_HALF, CUBE_HALF, CUBE_HALF], 0.24), 0.05);
  /** 가장 가까운 면에서 본 글자까지의 거리 */
  const inkAt = (x, y, z) => {
    const at = [x, y - CUBE_HALF, z];
    const axis = [0, 1, 2].reduce((best, i) =>
      Math.abs(at[i]) > Math.abs(at[best]) ? i : best
    );
    const sign = Math.sign(at[axis]) || 1;
    const [u, v] = [
      [-sign * at[2], at[1]],
      [at[0], -sign * at[2]],
      [sign * at[0], at[1]],
    ][axis];
    return distanceToStrokes(strokes, u / 0.6, v / 0.6) * 0.6 - 0.075;
  };
  m.disp = (x, y, z) =>
    -0.03 * Math.min(1, Math.max(0, 0.5 - inkAt(x, y, z) / 0.03));
  m.paint = (x, y, z) => (inkAt(x, y, z) < 0 ? 1 : 0);
  return {
    model: m,
    palette: [CUBE_COLORS[index % CUBE_COLORS.length], EYE_WHITE],
    min: [-0.86, -0.1, -0.86],
    max: [0.86, 1.62, 0.86],
    triangles: 2400,
    cell: 0.03,
  };
}

export const letters = Object.fromEntries([
  ...Object.entries(ALPHABET).map(([key, strokes], index) => [
    `letter-${key}`,
    () => alphabet(strokes, index),
  ]),
  ...HANGUL_KEYS.map((key, index) => [
    `hangul-${key}`,
    () => hangul(key, index),
  ]),
]);
