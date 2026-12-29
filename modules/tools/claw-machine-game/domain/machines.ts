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
  /** 조준하고 옮길 때 몸통의 높이 */
  travelHeight: number;
  /** 벽에서 이만큼 안쪽까지만 조준한다. */
  aimMargin: number;
}

export interface MachineSpec {
  id: 'medium';
  name: string;
  halfWidth: number;
  halfDepth: number;
  height: number;
  chute: ChuteSpec;
  claw: ClawSpec;
}

export const MEDIUM_MACHINE: MachineSpec = {
  id: 'medium',
  name: '인형뽑기',
  halfWidth: 3.45,
  halfDepth: 2.6,
  height: 8.3,
  chute: { x: 2.05, z: 1.2, size: 2.8, rimHeight: 0.7, depth: 3 },
  claw: { fingerCount: 3, scale: 1.1, travelHeight: 5.6, aimMargin: 0.8 },
};

/** 동전을 넣은 뒤 조준할 수 있는 시간. 지나면 그 자리에서 집게가 내려간다. */
export const AIM_SECONDS = 20;

export const DEFAULT_GRIP_POWER = 80;
export const GRIP_POWER_BONUS = 10;
/** 연속으로 이만큼 놓치면 힘을 더할지 묻는다. */
export const MISSES_BEFORE_BONUS = 3;

/** 화면의 집게 힘(0~100)을 발 관절 모터의 세기로 바꾼다. */
export function toMotorStiffness(gripPower: number): number {
  return Math.min(100, Math.max(0, gripPower)) * 4;
}
