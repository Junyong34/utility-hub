import {
  BEANS,
  DINOS,
  FOREST_FRIENDS,
  LETTERS,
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

/** 가게에 놓인 순서 */
export const MACHINE_IDS = [
  'small-dino',
  'small',
  'small-alphabet',
  'medium-hangul',
  'medium-beans',
  'medium',
  'medium-snack',
  'medium-vehicle',
  'medium-forest',
  'large',
  'large-dino',
] as const;

export type MachineId = (typeof MACHINE_IDS)[number];

export interface MachineSpec {
  id: MachineId;
  /** 간판에 적는 이름 */
  name: string;
  /** 고르기 전에 무엇이 다른지 알려 주는 말 */
  summary: string;
  /** 이 기계에 들어가는 인형 */
  dollIds: readonly DollId[];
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

const PLUSHIES: readonly DollId[] = [...DINOS, ...FOREST_FRIENDS];

export const SMALL_MACHINE: MachineSpec = {
  id: 'small',
  name: '꼬마뽑기',
  summary: '작은 인형이 많고 집게도 작아요',
  dollIds: PLUSHIES,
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

export const MEDIUM_MACHINE: MachineSpec = {
  id: 'medium',
  name: '인형뽑기',
  summary: '집게와 인형이 보통 크기예요',
  dollIds: PLUSHIES,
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

export const LARGE_MACHINE: MachineSpec = {
  id: 'large',
  name: '대왕뽑기',
  summary: '인형은 큰데 집게는 작아서 가운데를 잘 맞춰야 해요',
  dollIds: PLUSHIES,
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

export const MACHINES: Readonly<Record<MachineId, MachineSpec>> = {
  'small-dino': {
    ...SMALL_MACHINE,
    id: 'small-dino',
    name: '꼬마공룡',
    summary: '작은 공룡만 모았어요',
    dollIds: DINOS,
    dollCounts: [12, 18],
  },
  small: SMALL_MACHINE,
  medium: MEDIUM_MACHINE,
  large: LARGE_MACHINE,
  'medium-forest': {
    ...MEDIUM_MACHINE,
    id: 'medium-forest',
    name: '숲속친구',
    summary: '여우와 수달 같은 동물 친구만 모았어요',
    dollIds: FOREST_FRIENDS,
    dollCounts: [12, 18],
  },
  'small-alphabet': {
    ...SMALL_MACHINE,
    id: 'small-alphabet',
    name: '알파벳뽑기',
    summary: 'A부터 Z까지 한 글자씩 들어 있어요',
    dollIds: LETTERS,
    dollCounts: [13, 26],
    defaultDollCount: 26,
  },
  'medium-hangul': {
    ...MEDIUM_MACHINE,
    id: 'medium-hangul',
    name: '가나다뽑기',
    summary: '가부터 하까지 한 글자씩 들어 있어요',
    dollIds: SYLLABLES,
    dollScale: 0.85,
    dollCounts: [7, 14],
    defaultDollCount: 14,
  },
  'medium-beans': {
    ...MEDIUM_MACHINE,
    id: 'medium-beans',
    name: '말랑가득',
    summary: '동글동글한 말랑콩이 가득 쌓여 있어요',
    dollIds: BEANS,
    dollScale: 0.85,
    dollCounts: [30, 45, 60],
    defaultDollCount: 60,
    height: 9.4,
    // 가득 쌓인 인형이 저절로 넘어오지 않게 출구 벽을 높인다.
    chute: { ...MEDIUM_MACHINE.chute, rimHeight: 2.4 },
    // 옆 인형에 끼어 있어 빼내려면 힘이 더 든다.
    claw: { ...MEDIUM_MACHINE.claw, travelHeight: 6.8, gripRatio: 1.6 },
  },
  'medium-snack': {
    ...MEDIUM_MACHINE,
    id: 'medium-snack',
    name: '달콤간식',
    summary: '도넛과 아이스크림 같은 간식 인형이에요',
    dollIds: SNACKS,
    dollCounts: [12, 18],
  },
  'medium-vehicle': {
    ...MEDIUM_MACHINE,
    id: 'medium-vehicle',
    name: '부릉부릉',
    summary: '소방차와 포크레인 같은 탈것을 모았어요',
    dollIds: VEHICLES,
    dollCounts: [10, 15, 20],
    defaultDollCount: 20,
    claw: { ...MEDIUM_MACHINE.claw, scale: 0.95 },
  },
  'large-dino': {
    ...LARGE_MACHINE,
    id: 'large-dino',
    name: '공룡대왕',
    summary: '커다란 공룡의 가운데를 노려야 들려요',
    dollIds: DINOS,
    dollCounts: [4, 6],
  },
};

/** 동전을 넣은 뒤 조준할 수 있는 시간. 지나면 그 자리에서 집게가 내려간다. */
export const AIM_SECONDS = 20;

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
