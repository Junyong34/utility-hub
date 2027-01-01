import {
  BEANS,
  DINOS,
  FOREST_FRIENDS,
  LETTERS,
  NUMBERS,
  PLUSH_NUMBERS,
  SNACKS,
  SYLLABLES,
  VEHICLES,
  type DollId,
} from './dolls.ts';

/** 길이 단위는 인형 키(약 2)를 기준으로 한 게임 단위다. */
export interface ChuteSpec {
  /** 출구 중심 */
  x: number;
  z: number;
  /** 정사각형 출구의 한 변 */
  size: number;
  /** 출구를 둘러싼 투명 벽의 높이 */
  rimHeight: number;
  depth: number;
}

export interface ClawSpec {
  fingerCount: number;
  scale: number;
  /** 인형 무게에 견준 발의 힘. 중형이 1이다. */
  gripRatio: number;
  /** 조준하고 옮길 때 몸통의 높이 */
  travelHeight: number;
  /** 벽에서 이만큼 안쪽까지만 조준한다. */
  aimMargin: number;
}

/** 안쪽 벽에 옅게 깔리는 그림. 그리는 코드는 machine-themes.ts에 있다. */
export type WallArt =
  | 'dots'
  | 'hills'
  | 'letters'
  | 'syllables'
  | 'numbers'
  | 'bubbles'
  | 'houses'
  | 'icing'
  | 'clouds'
  | 'trees'
  | 'stars'
  | 'night';

export interface MachineTheme {
  /** 몸통 색과 버튼에 쓰는 조금 진한 색 */
  body: string;
  deep: string;
  /** 간판 글자색 */
  sign: string;
  /** 테두리를 따라 켜지는 불빛 */
  light: string;
  /** 안쪽 벽의 위아래 색, 그 위 그림의 색과 종류 */
  wall: readonly [string, string];
  accent: string;
  art: WallArt;
  floor: string;
}

interface MachineDefinition {
  /** 간판에 적는 이름 */
  name: string;
  /** 고르기 전에 무엇이 다른지 알려 주는 말 */
  summary: string;
  theme: MachineTheme;
  /** 이 기계에 들어가는 인형 */
  dollIds: readonly DollId[];
  /** 인형을 쌓아 둘 때 쏟는 자리를 정한다. */
  size: 'small' | 'medium' | 'large';
  /** 중형 기계의 인형을 1로 본 인형 크기 */
  dollScale: number;
  /** 넣을 수 있는 인형 수. 개수마다 미리 쌓아 둔 배치가 있다. */
  dollCounts: readonly number[];
  defaultDollCount: number;
  halfWidth: number;
  halfDepth: number;
  height: number;
  chute: ChuteSpec;
  claw: ClawSpec;
}

/** 크기가 같은 기계가 함께 쓰는 값. 기계마다 따로 정할 것은 넣지 않는다. */
type MachineBase = Omit<
  MachineDefinition,
  'name' | 'summary' | 'theme' | 'dollIds'
>;

const SMALL: MachineBase = {
  size: 'small',
  dollScale: 0.75,
  dollCounts: [12, 18, 24],
  defaultDollCount: 18,
  halfWidth: 3.7,
  halfDepth: 2.6,
  height: 7.2,
  chute: { x: 2.6, z: 1.5, size: 2.2, rimHeight: 0.55, depth: 3 },
  claw: {
    fingerCount: 3,
    scale: 0.76,
    gripRatio: 1,
    travelHeight: 4.7,
    aimMargin: 0.6,
  },
};

const MEDIUM: MachineBase = {
  size: 'medium',
  dollScale: 1,
  dollCounts: [6, 12, 18, 24],
  defaultDollCount: 18,
  halfWidth: 4.4,
  halfDepth: 2.9,
  height: 8.3,
  chute: { x: 3, z: 1.5, size: 2.8, rimHeight: 0.7, depth: 3 },
  claw: {
    fingerCount: 3,
    scale: 1.1,
    gripRatio: 1,
    travelHeight: 5.6,
    aimMargin: 0.8,
  },
};

const LARGE: MachineBase = {
  size: 'large',
  dollScale: 1.4,
  dollCounts: [4, 6, 8],
  defaultDollCount: 6,
  halfWidth: 5,
  halfDepth: 3.5,
  height: 9.8,
  chute: { x: 3.05, z: 1.55, size: 3.9, rimHeight: 0.95, depth: 3.4 },
  claw: {
    // 인형만큼 큰 집게는 대충 내려도 잡힌다. 중형과 같은 크기로 두어 중심을 맞춰야 들리게 한다.
    fingerCount: 3,
    scale: 1.1,
    gripRatio: 0.1,
    travelHeight: 7,
    aimMargin: 1.1,
  },
};

const PLUSHIES: readonly DollId[] = [...DINOS, ...FOREST_FRIENDS];
const WHITE = '#ffffff';

/**
 * 가게의 모든 기계. 적은 순서대로 왼쪽부터 놓인다.
 * 기계를 더하려면 여기에 적고 settle-claw-piles로 인형을 쌓은 뒤
 * render-machine-pictures.mjs로 그림을 찍는다.
 */
const DEFINITIONS = {
  'small-dino': {
    ...SMALL,
    name: '꼬마공룡',
    summary: '작은 공룡만 모았어요',
    dollIds: DINOS,
    dollCounts: [12, 18],
    theme: {
      body: '#7dbb35',
      deep: '#5c9420',
      sign: WHITE,
      light: '#f2ffd0',
      wall: ['#e6f7d2', '#fdf6d8'],
      accent: '#b9dd8c',
      art: 'hills',
      floor: '#e9dcae',
    },
  },
  small: {
    ...SMALL,
    name: '꼬마뽑기',
    summary: '작은 인형이 많고 집게도 작아요',
    dollIds: PLUSHIES,
    theme: {
      body: '#22aace',
      deep: '#15839f',
      sign: WHITE,
      light: '#dcfaff',
      wall: ['#d3f3fa', '#f0fbfd'],
      accent: '#a5e2ef',
      art: 'dots',
      floor: '#c9ecf3',
    },
  },
  'small-alphabet': {
    ...SMALL,
    name: '알파벳뽑기',
    summary: 'A부터 Z까지 한 글자씩 들어 있어요',
    dollIds: LETTERS,
    dollCounts: [13, 26],
    defaultDollCount: 26,
    theme: {
      body: '#6370ea',
      deep: '#4550c4',
      sign: WHITE,
      light: '#e6e8ff',
      wall: ['#e2e5ff', '#f6f3ff'],
      accent: '#c5cbfb',
      art: 'letters',
      floor: '#dcdff8',
    },
  },
  'medium-hangul': {
    ...MEDIUM,
    name: '가나다뽑기',
    summary: '가부터 하까지 한 글자씩 들어 있어요',
    dollIds: SYLLABLES,
    dollScale: 0.85,
    dollCounts: [7, 14],
    defaultDollCount: 14,
    theme: {
      body: '#fbbd22',
      deep: '#e79c00',
      sign: '#4a2f00',
      light: '#fff6cf',
      wall: ['#fff3c4', '#fffbea'],
      accent: '#fbdf87',
      art: 'syllables',
      floor: '#ffe9a9',
    },
  },
  'medium-number': {
    ...MEDIUM,
    name: '숫자뽑기',
    summary: '0부터 10까지 블록 숫자예요',
    dollIds: NUMBERS,
    dollCounts: [11, 22],
    defaultDollCount: 22,
    theme: {
      body: '#8a5be0',
      deep: '#6a3fbd',
      sign: WHITE,
      light: '#f0e6ff',
      wall: ['#e9defc', '#fff6e4'],
      accent: '#cdb6f4',
      art: 'numbers',
      floor: '#e0d3f5',
    },
  },
  'medium-plush': {
    ...MEDIUM,
    name: '곰돌이숫자',
    summary: '0부터 10까지 곰돌이 귀 숫자예요',
    dollIds: PLUSH_NUMBERS,
    dollCounts: [11, 22],
    defaultDollCount: 22,
    theme: {
      body: '#b9774a',
      deep: '#935a33',
      sign: WHITE,
      light: '#fff0dc',
      wall: ['#ffe6cc', '#fff8ec'],
      accent: '#f3c79a',
      art: 'numbers',
      floor: '#f6dcbc',
    },
  },
  'medium-beans': {
    ...MEDIUM,
    name: '말랑가득',
    summary: '동글동글한 말랑콩이 가득 쌓여 있어요',
    dollIds: BEANS,
    dollScale: 0.85,
    dollCounts: [30, 45, 60],
    defaultDollCount: 60,
    height: 9.4,
    // 가득 쌓인 인형이 저절로 넘어오지 않게 출구 벽을 높인다.
    chute: { ...MEDIUM.chute, rimHeight: 2.4 },
    // 옆 인형에 끼어 있어 빼내려면 힘이 더 든다.
    claw: { ...MEDIUM.claw, travelHeight: 6.8, gripRatio: 1.6 },
    theme: {
      body: '#f4749c',
      deep: '#d64a78',
      sign: WHITE,
      light: '#ffe8ef',
      wall: ['#ffdfe8', '#fff3f4'],
      accent: '#ffc9d7',
      art: 'bubbles',
      floor: '#ffe6ea',
    },
  },
  medium: {
    ...MEDIUM,
    name: '인형뽑기',
    summary: '집게와 인형이 보통 크기예요',
    dollIds: PLUSHIES,
    theme: {
      body: '#fb6a26',
      deep: '#d94c0c',
      sign: WHITE,
      light: '#ffeed8',
      wall: ['#ffe6c9', '#fff6e8'],
      accent: '#ffcf9e',
      art: 'houses',
      floor: '#ffdcb0',
    },
  },
  'medium-snack': {
    ...MEDIUM,
    name: '달콤간식',
    summary: '도넛과 아이스크림 같은 간식 인형이에요',
    dollIds: SNACKS,
    dollCounts: [12, 18],
    theme: {
      body: '#3fbfa5',
      deep: '#279680',
      sign: WHITE,
      light: '#dcfff6',
      wall: ['#ffe9ee', '#fff8ee'],
      accent: '#ffabc3',
      art: 'icing',
      floor: '#fbe3cf',
    },
  },
  'medium-vehicle': {
    ...MEDIUM,
    name: '부릉부릉',
    summary: '소방차와 포크레인 같은 탈것을 모았어요',
    dollIds: VEHICLES,
    dollCounts: [10, 15, 20],
    defaultDollCount: 20,
    claw: { ...MEDIUM.claw, scale: 0.95 },
    theme: {
      body: '#2c6fe4',
      deep: '#1b51b4',
      sign: WHITE,
      light: '#dfeeff',
      wall: ['#bfe3ff', '#eaf7ff'],
      accent: WHITE,
      art: 'clouds',
      floor: '#cfd8e2',
    },
  },
  'medium-forest': {
    ...MEDIUM,
    name: '숲속친구',
    summary: '여우와 수달 같은 동물 친구만 모았어요',
    dollIds: FOREST_FRIENDS,
    dollCounts: [12, 18],
    theme: {
      body: '#33935a',
      deep: '#217043',
      sign: WHITE,
      light: '#e3ffe6',
      wall: ['#d9f1dc', '#f3f9e6'],
      accent: '#a5d6ad',
      art: 'trees',
      floor: '#dfe6bd',
    },
  },
  large: {
    ...LARGE,
    name: '대왕뽑기',
    summary: '인형은 큰데 집게는 작아서 가운데를 잘 맞춰야 해요',
    dollIds: PLUSHIES,
    theme: {
      body: '#e6407d',
      deep: '#bb2660',
      sign: WHITE,
      light: '#ffe0ec',
      wall: ['#ffd9e6', '#fff1e9'],
      accent: '#ffb3cb',
      art: 'stars',
      floor: '#ffdfe2',
    },
  },
  'large-dino': {
    ...LARGE,
    name: '공룡대왕',
    summary: '커다란 공룡의 가운데를 노려야 들려요',
    dollIds: DINOS,
    dollCounts: [4, 6],
    theme: {
      body: '#5a45ad',
      deep: '#402f86',
      sign: WHITE,
      light: '#e8e0ff',
      wall: ['#a99ae6', '#f3c9d8'],
      accent: '#7f6cca',
      art: 'night',
      floor: '#d9cdf0',
    },
  },
} satisfies Record<string, MachineDefinition>;

export type MachineId = keyof typeof DEFINITIONS;

export interface MachineSpec extends MachineDefinition {
  id: MachineId;
}

/** 가게에 놓인 순서 */
export const MACHINE_IDS = Object.keys(DEFINITIONS) as readonly MachineId[];

export const MACHINES = Object.fromEntries(
  MACHINE_IDS.map((id): [MachineId, MachineSpec] => [
    id,
    { id, ...DEFINITIONS[id] },
  ])
) as Readonly<Record<MachineId, MachineSpec>>;

export const MEDIUM_MACHINE = MACHINES.medium;

/** 동전을 넣은 뒤 조준할 수 있는 시간. 지나면 그 자리에서 집게가 내려간다. */
export const AIM_SECONDS = 20;

const HURRY_SECONDS = 5;

/** 조준할 시간이 얼마 안 남았는지. 숫자가 빨개지고 노래가 빨라진다. */
export function isHurrying(secondsLeft: number | null): boolean {
  return secondsLeft !== null && secondsLeft <= HURRY_SECONDS;
}

export const DEFAULT_GRIP_POWER = 80;
export const GRIP_POWER_BONUS = 10;
/** 연속으로 이만큼 놓치면 힘을 더할지 묻는다. */
export const MISSES_BEFORE_BONUS = 3;

/**
 * 화면의 집게 힘(0~100)을 발 관절 모터의 세기로 바꾼다.
 * 무게는 크기의 세제곱, 발 길이는 크기만큼 늘어서 네제곱으로 맞춘다.
 */
export function toMotorStiffness(
  gripPower: number,
  { dollScale, claw }: MachineSpec
): number {
  return (
    Math.min(100, Math.max(0, gripPower)) * 4 * dollScale ** 4 * claw.gripRatio
  );
}
