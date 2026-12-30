import type { CoinGrant } from './coin-wallet.ts';
import { MACHINES, type MachineId } from './machines.ts';

export const SWEEP_COINS = 3;
/** 이만큼 이하로 남으면 싹쓸이가 가깝다고 알린다. */
export const ALMOST_SWEPT = 3;

/** 인형이 큰 기계부터. 마지막 다음은 처음으로 돌아간다. */
const COURSE: readonly MachineId[] = [
  'large',
  'large-dino',
  'medium',
  'medium-snack',
  'medium-vehicle',
  'medium-forest',
  'medium-hangul',
  'medium-beans',
  'small',
  'small-alphabet',
  'small-dino',
];

export interface AfterSweep {
  machineName: string;
  /** 인형을 다 뽑는 데 쓴 판 수 */
  plays: number;
  grant: CoinGrant;
  nextMachine: MachineId;
}

/**
 * 인형을 다 뽑은 뒤 무엇을 줄지 정한다. 지금은 동전과 다음 기계다.
 * 이어지는 방식을 바꿀 때 이 함수와 화면의 SweepCard, SweepDeck만 고친다.
 */
export function planAfterSweep(
  machine: MachineId,
  plays: number,
  /** 인형을 놓을 때마다 달라지는 번호. 한 번 비운 기계에서 두 번 받지 않게 한다. */
  pile: number
): AfterSweep {
  const next = (COURSE.indexOf(machine) + 1) % COURSE.length;
  return {
    machineName: MACHINES[machine].name,
    plays,
    grant: { id: `sweep-${pile}`, coins: SWEEP_COINS },
    nextMachine: COURSE[next],
  };
}
