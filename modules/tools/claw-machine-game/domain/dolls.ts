import {
  ALPHABET,
  ALPHABET_KEYS,
  DIGITS,
  DIGIT_KEYS,
  HANGUL,
  HANGUL_KEYS,
  ROUND_DIGITS,
  strokeColliders,
  type AlphabetKey,
  type DigitKey,
  type HangulKey,
} from './letters.ts';

export type Vector3Tuple = readonly [x: number, y: number, z: number];

/** 인형 밑면 가운데가 원점이다. tilt는 z축 회전(라디안)이다. */
export type ColliderShape =
  | { kind: 'ball'; radius: number; at: Vector3Tuple }
  | {
      kind: 'capsule';
      radius: number;
      /** 양 끝 반구를 뺀 가운데 길이 */
      length: number;
      at: Vector3Tuple;
      tilt: number;
    }
  | { kind: 'box'; half: Vector3Tuple; at: Vector3Tuple };

export const DINOS = ['trex', 'brachio', 'tri'] as const;
export const FOREST_FRIENDS = [
  'fox',
  'otter',
  'hedgehog',
  'raccoon',
  'sheep',
] as const;
export const BEANS = [
  'chick',
  'frog',
  'bunny',
  'cat',
  'panda',
  'octopus',
] as const;
export const SNACKS = [
  'donut',
  'icecream',
  'cupcake',
  'strawberry',
  'pudding',
] as const;
export const VEHICLES = [
  'bus',
  'police',
  'ambulance',
  'firetruck',
  'mixer',
  'excavator',
  'bulldozer',
  'train',
  'plane',
  'rocket',
] as const;
export const LETTERS = ALPHABET_KEYS.map(key => `letter-${key}` as const);
export const SYLLABLES = HANGUL_KEYS.map(key => `hangul-${key}` as const);
export const NUMBERS = DIGIT_KEYS.map(key => `number-${key}` as const);
export const PLUSH_NUMBERS = DIGIT_KEYS.map(key => `plush-${key}` as const);

type FigureId =
  | (typeof DINOS)[number]
  | (typeof FOREST_FRIENDS)[number]
  | (typeof BEANS)[number]
  | (typeof SNACKS)[number]
  | (typeof VEHICLES)[number];
export type DollId =
  | FigureId
  | `letter-${AlphabetKey}`
  | `hangul-${HangulKey}`
  | `number-${DigitKey}`
  | `plush-${DigitKey}`;

/** 진열장에 놓인 순서 */
export const DOLL_IDS: readonly DollId[] = [
  ...DINOS,
  ...FOREST_FRIENDS,
  ...BEANS,
  ...SNACKS,
  ...VEHICLES,
  ...LETTERS,
  ...SYLLABLES,
  ...NUMBERS,
  ...PLUSH_NUMBERS,
];

export interface DollSpec {
  id: DollId;
  name: string;
  mass: number;
  colliders: readonly ColliderShape[];
}

function ball(radius: number, ...at: [number, number, number]): ColliderShape {
  return { kind: 'ball', radius, at };
}

function capsule(
  radius: number,
  length: number,
  at: Vector3Tuple,
  tilt = 0
): ColliderShape {
  return { kind: 'capsule', radius, length, at, tilt };
}

function box(half: Vector3Tuple, at: Vector3Tuple): ColliderShape {
  return { kind: 'box', half, at };
}

/** 말랑콩은 몸이 모두 같은 크기라 한 모양을 함께 쓴다. */
function bean(id: FigureId, name: string): DollSpec {
  return {
    id,
    name,
    mass: 0.7,
    colliders: [
      ball(0.69, 0, 0.7, 0),
      ball(0.6, 0.15, 0.68, 0),
      ball(0.6, -0.15, 0.68, 0),
    ],
  };
}

/** 바퀴 네 개. 차체 상자만으로는 바닥이 평평해 집게가 걸리지 않는다. */
function wheels(radius: number, ...xs: number[]): ColliderShape[] {
  return xs.flatMap(x => [
    ball(radius, x, radius, 0.32),
    ball(radius, x, radius, -0.32),
  ]);
}

const LETTER_SPECS = Object.fromEntries<DollSpec>(
  ALPHABET_KEYS.map(key => [
    `letter-${key}`,
    {
      id: `letter-${key}`,
      name: `알파벳 ${key.toUpperCase()}`,
      mass: 0.7,
      colliders: strokeColliders(ALPHABET[key]),
    },
  ])
) as Record<`letter-${AlphabetKey}`, DollSpec>;

const SYLLABLE_SPECS = Object.fromEntries<DollSpec>(
  HANGUL_KEYS.map(key => [
    `hangul-${key}`,
    {
      id: `hangul-${key}`,
      name: `글자 ${HANGUL[key]}`,
      mass: 0.9,
      colliders: [box([0.74, 0.74, 0.74], [0, 0.76, 0])],
    },
  ])
) as Record<`hangul-${HangulKey}`, DollSpec>;

const NUMBER_SPECS = Object.fromEntries<DollSpec>(
  DIGIT_KEYS.map(key => [
    `number-${key}`,
    {
      id: `number-${key}`,
      name: `블록 숫자 ${key}`,
      mass: 0.8,
      colliders: strokeColliders(DIGITS[key]),
    },
  ])
) as Record<`number-${DigitKey}`, DollSpec>;

const PLUSH_NUMBER_SPECS = Object.fromEntries<DollSpec>(
  DIGIT_KEYS.map(key => [
    `plush-${key}`,
    {
      id: `plush-${key}`,
      name: `곰돌이 숫자 ${key}`,
      mass: 0.8,
      colliders: strokeColliders(ROUND_DIGITS[key]),
    },
  ])
) as Record<`plush-${DigitKey}`, DollSpec>;

/**
 * 집게가 걸릴 부위만 단순 도형으로 만든다. 볼과 눈 같은 장식은 뺀다.
 * 발이 닿는 곳에는 얇은 상자를 쓰지 않는다. 발이 뚫고 들어가 끼기 쉽다.
 */
export const DOLLS: Readonly<Record<DollId, DollSpec>> = {
  trex: {
    id: 'trex',
    name: '티라노',
    mass: 1.4,
    colliders: [
      ball(0.56, 0, 0.76, -0.04),
      ball(0.52, 0, 1.92, 0.06),
      ball(0.38, 0, 1.78, 0.6),
      ball(0.23, 0.45, 0.22, 0.14),
      ball(0.23, -0.45, 0.22, 0.14),
      ball(0.28, 0, 0.5, -0.85),
    ],
  },
  brachio: {
    id: 'brachio',
    name: '브라키오',
    mass: 1.3,
    colliders: [
      capsule(0.48, 0.5, [0.2, 0.96, 0], Math.PI / 2),
      capsule(0.21, 0.95, [-0.72, 1.85, 0.05], 0.12),
      ball(0.3, -0.82, 2.64, 0.25),
      ball(0.2, 1.3, 0.66, 0.08),
      box([0.68, 0.3, 0.44], [0.12, 0.3, 0]),
    ],
  },
  tri: {
    id: 'tri',
    name: '트리케라',
    mass: 1.4,
    colliders: [
      ball(0.58, 0, 0.8, -0.35),
      capsule(0.34, 0.86, [0, 1.52, 0.08], Math.PI / 2),
      ball(0.48, 0, 1.03, 0.65),
      capsule(0.08, 0.4, [0.33, 1.76, 0.88]),
      capsule(0.08, 0.4, [-0.33, 1.76, 0.88]),
      box([0.56, 0.28, 0.6], [0, 0.28, -0.25]),
    ],
  },
  fox: {
    id: 'fox',
    name: '꼬리 안은 여우',
    mass: 1,
    colliders: [
      ball(0.5, 0, 0.56, 0),
      ball(0.56, 0, 1.34, 0.02),
      ball(0.33, 0.85, 0.42, 0.1),
      ball(0.32, 0.4, 0.58, 0.6),
      capsule(0.16, 0.14, [0.47, 1.83, 0], -0.32),
      capsule(0.16, 0.14, [-0.47, 1.83, 0], 0.32),
    ],
  },
  otter: {
    id: 'otter',
    name: '조개 수달',
    mass: 0.9,
    colliders: [
      ball(0.55, 0, 0.6, 0.02),
      ball(0.54, 0, 1.45, 0.02),
      ball(0.2, 0.3, 0.16, 0.36),
      ball(0.2, -0.3, 0.16, 0.36),
      ball(0.2, 0.55, 0.2, -0.5),
    ],
  },
  hedgehog: {
    id: 'hedgehog',
    name: '밤송이 고슴도치',
    mass: 0.8,
    colliders: [
      ball(0.78, 0, 0.82, -0.16),
      ball(0.24, 0, 0.74, 0.52),
      ball(0.16, 0.27, 0.14, 0.42),
      ball(0.16, -0.27, 0.14, 0.42),
    ],
  },
  raccoon: {
    id: 'raccoon',
    name: '줄꼬리 너구리',
    mass: 1.1,
    colliders: [
      ball(0.55, 0, 0.58, 0.02),
      ball(0.57, 0, 1.42, 0.02),
      ball(0.2, 0.3, 0.16, 0.36),
      ball(0.2, -0.3, 0.16, 0.36),
      capsule(0.2, 0.5, [0.8, 0.65, -0.28], -0.7),
    ],
  },
  sheep: {
    id: 'sheep',
    name: '구름 양',
    mass: 0.7,
    colliders: [
      ball(0.72, 0, 0.78, -0.05),
      ball(0.42, 0, 1.25, 0.42),
      capsule(0.13, 0.12, [0.3, 0.17, 0.22]),
      capsule(0.13, 0.12, [-0.3, 0.17, 0.22]),
      capsule(0.13, 0.12, [0.3, 0.17, -0.3]),
      capsule(0.13, 0.12, [-0.3, 0.17, -0.3]),
    ],
  },
  chick: bean('chick', '병아리콩'),
  frog: bean('frog', '개구리콩'),
  bunny: bean('bunny', '토끼콩'),
  cat: bean('cat', '고양이콩'),
  panda: bean('panda', '판다콩'),
  octopus: bean('octopus', '문어콩'),
  donut: {
    id: 'donut',
    name: '딸기 도넛',
    mass: 0.9,
    colliders: Array.from({ length: 8 }, (_, index) =>
      ball(
        0.33,
        Math.cos((index * Math.PI) / 4) * 0.53,
        0.88 + Math.sin((index * Math.PI) / 4) * 0.53,
        0
      )
    ),
  },
  icecream: {
    id: 'icecream',
    name: '아이스크림',
    mass: 0.9,
    colliders: [
      ball(0.17, 0, 0.18, 0),
      ball(0.3, 0, 0.58, 0),
      ball(0.54, 0, 1.12, 0),
      ball(0.4, 0, 1.6, 0),
    ],
  },
  cupcake: {
    id: 'cupcake',
    name: '컵케이크',
    mass: 1,
    colliders: [
      ball(0.5, 0, 0.51, 0),
      capsule(0.28, 0.86, [0, 0.95, 0], Math.PI / 2),
      ball(0.62, 0, 0.98, 0),
      ball(0.36, 0, 1.44, 0),
    ],
  },
  strawberry: {
    id: 'strawberry',
    name: '딸기',
    mass: 0.9,
    colliders: [ball(0.24, 0, 0.26, 0), ball(0.62, 0, 0.95, 0)],
  },
  pudding: {
    id: 'pudding',
    name: '푸딩',
    mass: 1,
    colliders: [
      box([0.52, 0.32, 0.52], [0, 0.34, 0]),
      ball(0.64, 0, 0.67, 0),
      ball(0.3, 0, 1.38, 0),
    ],
  },
  bus: {
    id: 'bus',
    name: '노란 버스',
    mass: 1.2,
    colliders: [
      box([0.98, 0.58, 0.48], [0, 0.9, 0]),
      ...wheels(0.27, -0.6, 0.6),
    ],
  },
  firetruck: {
    id: 'firetruck',
    name: '소방차',
    mass: 1.2,
    colliders: [
      box([0.76, 0.5, 0.46], [-0.3, 0.88, 0]),
      box([0.38, 0.52, 0.48], [0.72, 0.88, 0]),
      ...wheels(0.27, -0.65, 0.62),
    ],
  },
  police: {
    id: 'police',
    name: '경찰차',
    mass: 1.1,
    colliders: [
      box([1.06, 0.26, 0.48], [0, 0.62, 0]),
      box([0.56, 0.3, 0.42], [-0.1, 1.08, 0]),
      ...wheels(0.28, -0.68, 0.68),
    ],
  },
  ambulance: {
    id: 'ambulance',
    name: '구급차',
    mass: 1.2,
    colliders: [
      box([0.78, 0.58, 0.48], [-0.28, 0.94, 0]),
      box([0.36, 0.36, 0.46], [0.76, 0.72, 0]),
      ...wheels(0.28, -0.66, 0.64),
    ],
  },
  mixer: {
    id: 'mixer',
    name: '레미콘',
    mass: 1.2,
    colliders: [
      box([0.34, 0.5, 0.48], [0.82, 0.88, 0]),
      ball(0.4, 0.08, 1.02, 0),
      ball(0.5, -0.42, 1.18, 0),
      ball(0.27, -0.94, 1.38, 0),
      ...wheels(0.27, -0.78, 0.72),
    ],
  },
  excavator: {
    id: 'excavator',
    name: '포크레인',
    mass: 1.2,
    colliders: [
      box([0.78, 0.26, 0.58], [0, 0.29, 0]),
      box([0.56, 0.3, 0.48], [-0.32, 0.9, 0]),
      ball(0.4, -0.3, 1.36, 0.08),
      ball(0.17, 0.3, 1.3, 0),
      ball(0.17, 0.52, 1.74, 0),
      ball(0.17, 0.78, 1.98, 0),
      ball(0.15, 0.94, 1.56, 0),
      ball(0.25, 1, 0.98, 0),
    ],
  },
  bulldozer: {
    id: 'bulldozer',
    name: '불도저',
    mass: 1.3,
    colliders: [
      box([0.78, 0.26, 0.58], [0, 0.29, 0]),
      box([0.8, 0.3, 0.4], [-0.1, 0.84, 0]),
      box([0.4, 0.36, 0.4], [-0.42, 1.44, 0]),
      ...[-0.68, 0, 0.68].flatMap(z => [
        ball(0.17, 1.12, 0.26, z),
        ball(0.17, 1.12, 0.86, z),
      ]),
    ],
  },
  train: {
    id: 'train',
    name: '칙칙폭폭 기차',
    mass: 1.2,
    colliders: [
      capsule(0.42, 0.9, [0.4, 0.8, 0], Math.PI / 2),
      box([0.48, 0.66, 0.48], [-0.62, 1.04, 0]),
      ...wheels(0.26, -0.65, 0.7),
    ],
  },
  plane: {
    id: 'plane',
    name: '비행기',
    mass: 1,
    colliders: [
      capsule(0.42, 1.3, [0, 0.68, 0], Math.PI / 2),
      ball(0.16, 0.1, 0.62, 0.9),
      ball(0.16, 0.1, 0.62, -0.9),
      ball(0.2, 0.1, 0.62, 0.6),
      ball(0.2, 0.1, 0.62, -0.6),
      ball(0.16, -1, 1.3, 0),
    ],
  },
  rocket: {
    id: 'rocket',
    name: '로켓',
    mass: 1.1,
    colliders: [
      ball(0.5, 0, 0.95, 0),
      ball(0.45, 0, 1.4, 0),
      ball(0.24, 0, 1.8, 0),
      ...[1, 3, 5, 7].map(index =>
        ball(
          0.16,
          Math.cos((index * Math.PI) / 4) * 0.72,
          0.28,
          Math.sin((index * Math.PI) / 4) * 0.72
        )
      ),
    ],
  },
  ...LETTER_SPECS,
  ...SYLLABLE_SPECS,
  ...NUMBER_SPECS,
  ...PLUSH_NUMBER_SPECS,
};
