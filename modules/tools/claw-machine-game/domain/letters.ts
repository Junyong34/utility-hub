import type { ColliderShape } from './dolls.ts';

/** 글자를 정면에서 본 평면의 점. 밑면 가운데가 원점이다. */
export type Point = readonly [x: number, y: number];

export interface Stroke {
  points: readonly Point[];
  /** 점 사이를 부드럽게 잇는 획. 모델을 만들 때만 쓰고 충돌 모양은 직선으로 잇는다. */
  isCurved?: boolean;
}

/** 획의 굵기(반지름) */
export const STROKE_RADIUS = 0.235;

const TOP = 1.66;
const LOW = STROKE_RADIUS;
const MIDDLE = 0.95;

const line = (...points: Point[]): Stroke => ({ points });
const curve = (...points: Point[]): Stroke => ({ points, isCurved: true });

/** 각도는 오른쪽이 0도이고 시계 반대 방향으로 커진다. */
function arc(
  [centerX, centerY]: Point,
  [radiusX, radiusY]: Point,
  from: number,
  to: number,
  count: number
): Stroke {
  return curve(
    ...Array.from({ length: count + 1 }, (_, index): Point => {
      const angle = ((from + ((to - from) * index) / count) * Math.PI) / 180;
      return [
        centerX + Math.cos(angle) * radiusX,
        centerY + Math.sin(angle) * radiusY,
      ];
    })
  );
}

const stem = (x: number) => line([x, LOW], [x, TOP]);
const bowl = curve(
  [-0.48, TOP],
  [0.05, TOP],
  [0.42, 1.52],
  [0.42, 1.06],
  [0.05, 0.9],
  [-0.48, 0.9]
);
const ROUND: Point = [0.62, (TOP - LOW) / 2];

/** 풍선처럼 통통한 A부터 Z. 모델과 충돌 모양이 같은 획을 쓴다. */
export const ALPHABET = {
  a: [
    line([-0.62, LOW], [0, TOP], [0.62, LOW]),
    line([-0.36, 0.72], [0.36, 0.72]),
  ],
  b: [
    stem(-0.48),
    curve(
      [-0.48, TOP],
      [0, TOP],
      [0.34, 1.5],
      [0.34, 1.16],
      [0, 1],
      [-0.48, 1]
    ),
    curve([0, 1], [0.5, 0.82], [0.5, 0.42], [0.05, LOW], [-0.48, LOW]),
  ],
  c: [arc([0.06, MIDDLE], ROUND, 48, 312, 8)],
  d: [
    stem(-0.5),
    curve([-0.5, TOP], [0, TOP], [0.5, 1.3], [0.5, 0.6], [0, LOW], [-0.5, LOW]),
  ],
  e: [
    line([0.45, TOP], [-0.45, TOP], [-0.45, LOW], [0.45, LOW]),
    line([-0.45, MIDDLE], [0.3, MIDDLE]),
  ],
  f: [
    line([0.45, TOP], [-0.42, TOP], [-0.42, LOW]),
    line([-0.42, MIDDLE], [0.28, MIDDLE]),
  ],
  g: [
    arc([0.02, MIDDLE], ROUND, 48, 330, 8),
    line([0.6, 0.55], [0.6, 0.88], [0.18, 0.88]),
  ],
  h: [stem(-0.52), stem(0.52), line([-0.52, MIDDLE], [0.52, MIDDLE])],
  i: [
    stem(0),
    line([-0.36, TOP], [0.36, TOP]),
    line([-0.36, LOW], [0.36, LOW]),
  ],
  j: [
    line([0, TOP], [0.4, TOP], [0.4, 0.68]),
    arc([-0.05, 0.68], [0.45, 0.445], 0, -170, 5),
  ],
  k: [
    stem(-0.5),
    line([0.5, TOP], [-0.4, 0.88]),
    line([-0.12, 1.08], [0.54, LOW]),
  ],
  l: [line([-0.42, TOP], [-0.42, LOW], [0.46, LOW])],
  m: [line([-0.7, LOW], [-0.62, TOP], [0, 0.68], [0.62, TOP], [0.7, LOW])],
  n: [line([-0.52, LOW], [-0.52, TOP], [0.52, LOW], [0.52, TOP])],
  o: [arc([0, MIDDLE], ROUND, 0, 360, 10)],
  p: [stem(-0.48), bowl],
  q: [arc([0, MIDDLE], ROUND, 0, 360, 10), line([0.24, 0.62], [0.62, LOW])],
  r: [stem(-0.48), bowl, line([-0.02, 0.88], [0.52, LOW])],
  s: [
    curve(
      [0.5, 1.4],
      [0.22, TOP],
      [-0.26, 1.64],
      [-0.48, 1.32],
      [-0.2, 1.02],
      [0.24, 0.88],
      [0.5, 0.56],
      [0.24, 0.27],
      [-0.24, LOW],
      [-0.52, 0.48]
    ),
  ],
  t: [line([-0.56, TOP], [0.56, TOP]), stem(0)],
  u: [
    line([-0.52, TOP], [-0.52, 0.76]),
    arc([0, 0.76], [0.52, 0.525], 180, 360, 6),
    line([0.52, 0.76], [0.52, TOP]),
  ],
  v: [line([-0.6, TOP], [0, LOW], [0.6, TOP])],
  w: [line([-0.84, TOP], [-0.44, LOW], [0, 1.16], [0.44, LOW], [0.84, TOP])],
  x: [line([-0.54, TOP], [0.54, LOW]), line([0.54, TOP], [-0.54, LOW])],
  y: [line([-0.56, TOP], [0, 0.92], [0.56, TOP]), line([0, 0.92], [0, LOW])],
  z: [line([-0.5, TOP], [0.5, TOP], [-0.5, LOW], [0.5, LOW])],
} as const satisfies Record<string, readonly Stroke[]>;

export type AlphabetKey = keyof typeof ALPHABET;
export const ALPHABET_KEYS = Object.keys(ALPHABET) as AlphabetKey[];

/** 가부터 하까지. 폭신한 정육면체의 여섯 면에 글자를 새긴다. */
export const HANGUL = {
  ga: '가',
  na: '나',
  da: '다',
  ra: '라',
  ma: '마',
  ba: '바',
  sa: '사',
  aa: '아',
  ja: '자',
  cha: '차',
  ka: '카',
  ta: '타',
  pa: '파',
  ha: '하',
} as const;

export type HangulKey = keyof typeof HANGUL;
export const HANGUL_KEYS = Object.keys(HANGUL) as HangulKey[];

const SIDE = 0.44;
/** 숫자를 이루는 블록 다섯 층의 가운데 높이 */
const [Y0, , Y2, Y3, Y4] = [0, 1, 2, 3, 4].map(row => LOW + row * 0.43);

/** 블록을 쌓은 것처럼 각진 0부터 10. 모델과 충돌 모양이 같은 획을 쓴다. */
export const DIGITS = {
  0: [line([-SIDE, Y0], [SIDE, Y0], [SIDE, Y4], [-SIDE, Y4], [-SIDE, Y0])],
  1: [
    line([-SIDE, Y0], [SIDE, Y0]),
    line([0, Y0], [0, Y4]),
    line([-SIDE, Y3], [0, Y3]),
  ],
  2: [
    line(
      [-SIDE, Y4],
      [SIDE, Y4],
      [SIDE, Y2],
      [-SIDE, Y2],
      [-SIDE, Y0],
      [SIDE, Y0]
    ),
  ],
  3: [
    line([-SIDE, Y4], [SIDE, Y4], [SIDE, Y0], [-SIDE, Y0]),
    line([-SIDE, Y2], [SIDE, Y2]),
  ],
  4: [line([-SIDE, Y4], [-SIDE, Y2], [SIDE, Y2]), line([SIDE, Y4], [SIDE, Y0])],
  5: [
    line(
      [SIDE, Y4],
      [-SIDE, Y4],
      [-SIDE, Y2],
      [SIDE, Y2],
      [SIDE, Y0],
      [-SIDE, Y0]
    ),
  ],
  6: [
    line(
      [SIDE, Y4],
      [-SIDE, Y4],
      [-SIDE, Y0],
      [SIDE, Y0],
      [SIDE, Y2],
      [-SIDE, Y2]
    ),
  ],
  7: [line([-SIDE, Y4], [SIDE, Y4], [SIDE, Y0])],
  8: [
    line([-SIDE, Y0], [SIDE, Y0], [SIDE, Y4], [-SIDE, Y4], [-SIDE, Y0]),
    line([-SIDE, Y2], [SIDE, Y2]),
  ],
  9: [
    line(
      [SIDE, Y2],
      [-SIDE, Y2],
      [-SIDE, Y4],
      [SIDE, Y4],
      [SIDE, Y0],
      [-SIDE, Y0]
    ),
  ],
  // 1과 0이 사이를 조금 띄우고 나란히 선다.
  10: [
    line([-0.78, Y0], [-0.78, Y4]),
    line([-0.14, Y0], [0.74, Y0], [0.74, Y4], [-0.14, Y4], [-0.14, Y0]),
  ],
} as const satisfies Record<number, readonly Stroke[]>;

export type DigitKey = keyof typeof DIGITS;
export const DIGIT_KEYS: readonly DigitKey[] = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
];

/** 둥글고 통통한 0부터 10. 폭신한 숫자 인형의 모델과 충돌 모양이 함께 쓴다. */
export const ROUND_DIGITS: Readonly<Record<DigitKey, readonly Stroke[]>> = {
  0: [arc([0, MIDDLE], [0.5, (TOP - LOW) / 2], 0, 360, 10)],
  1: [line([-0.34, 1.36], [0, TOP], [0, LOW]), line([-0.36, LOW], [0.36, LOW])],
  2: [
    curve(
      [-0.46, 1.3],
      [-0.28, 1.6],
      [0.1, TOP],
      [0.42, 1.38],
      [0.28, 0.98],
      [-0.44, LOW]
    ),
    line([-0.44, LOW], [0.48, LOW]),
  ],
  3: [
    curve([-0.42, 1.5], [0, TOP], [0.4, 1.42], [0.3, 1.08], [-0.06, 0.97]),
    curve([-0.06, 0.97], [0.38, 0.86], [0.46, 0.5], [0.08, LOW], [-0.44, 0.38]),
  ],
  4: [
    line([-0.16, TOP], [-0.48, 0.72], [0.54, 0.72]),
    line([0.26, 1.2], [0.26, LOW]),
  ],
  5: [
    line([0.4, TOP], [-0.36, TOP], [-0.42, 1.06]),
    curve(
      [-0.42, 1.06],
      [0.05, 1.12],
      [0.44, 0.85],
      [0.4, 0.45],
      [0, LOW],
      [-0.44, 0.36]
    ),
  ],
  6: [
    curve([0.3, TOP], [-0.2, 1.4], [-0.46, 0.95], [-0.46, 0.66]),
    arc([0, 0.67], [0.46, 0.435], 0, 360, 8),
  ],
  7: [line([-0.46, TOP], [0.46, TOP], [-0.06, LOW])],
  8: [
    arc([0, 1.3], [0.38, 0.36], 0, 360, 8),
    arc([0, 0.62], [0.48, 0.385], 0, 360, 8),
  ],
  9: [
    arc([0, 1.225], [0.46, 0.435], 0, 360, 8),
    curve([0.46, 1.24], [0.44, 0.9], [0.2, 0.5], [-0.3, LOW]),
  ],
  10: [
    line([-0.88, 1.42], [-0.62, TOP], [-0.62, LOW]),
    arc([0.27, MIDDLE], [0.41, (TOP - LOW) / 2], 0, 360, 10),
  ],
};

/** 획의 마디마다 캡슐 하나 */
export function strokeColliders(strokes: readonly Stroke[]): ColliderShape[] {
  return strokes.flatMap(({ points }) =>
    points.slice(1).map((to, index): ColliderShape => {
      const from = points[index];
      const [x, y] = [to[0] - from[0], to[1] - from[1]];
      return {
        kind: 'capsule',
        radius: STROKE_RADIUS,
        length: Math.hypot(x, y),
        at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 0],
        tilt: Math.atan2(-x, y),
      };
    })
  );
}
