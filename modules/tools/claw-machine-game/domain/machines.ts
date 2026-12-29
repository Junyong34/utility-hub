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

export const MACHINE_IDS = ['small', 'medium', 'large'] as const;

export type MachineId = (typeof MACHINE_IDS)[number];

export interface MachineSpec {
  id: MachineId;
  /** 간판에 적는 이름 */
  name: string;
  /** 고르기 전에 무엇이 다른지 알려 주는 말 */
  summary: string;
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

export const SMALL_MACHINE: MachineSpec = {
  id: 'small',
  name: '꼬마뽑기',
  summary: '작은 인형이 많고 집게도 작아요',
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
  summary: '큰 인형을 발 네 개로 들어요',
  dollScale: 1.4,
  dollCounts: [4, 6, 8],
  defaultDollCount: 6,
  halfWidth: 5,
  halfDepth: 3.5,
  height: 9.8,
  chute: { x: 3.05, z: 1.55, size: 3.9, rimHeight: 0.95, depth: 3.4 },
  claw: {
    fingerCount: 4,
    scale: 1.4,
    gripRatio: 0.2,
    travelHeight: 7,
    aimMargin: 1.1,
  },
};

export const MACHINES: Readonly<Record<MachineId, MachineSpec>> = {
  small: SMALL_MACHINE,
  medium: MEDIUM_MACHINE,
  large: LARGE_MACHINE,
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
