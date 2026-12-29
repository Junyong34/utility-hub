import type { MachineId } from '../../domain/machines.ts';
import type { DollPlacement } from './claw-simulation.ts';
import { LARGE_PILES } from './piles/large.ts';
import { MEDIUM_PILES } from './piles/medium.ts';
import { SMALL_PILES } from './piles/small.ts';

/** 기계와 인형 수마다 물리로 가라앉혀 둔 배치 */
export const PILES: Readonly<
  Record<
    MachineId,
    Readonly<Record<number, readonly (readonly DollPlacement[])[]>>
  >
> = {
  small: SMALL_PILES,
  medium: MEDIUM_PILES,
  large: LARGE_PILES,
};
