import type { MachineId } from '../../domain/machines.ts';
import type { DollPlacement } from './claw-simulation.ts';
import { LARGE_PILES } from './piles/large.ts';
import { LARGE_DINO_PILES } from './piles/large-dino.ts';
import { MEDIUM_PILES } from './piles/medium.ts';
import { MEDIUM_FOREST_PILES } from './piles/medium-forest.ts';
import { SMALL_PILES } from './piles/small.ts';
import { SMALL_DINO_PILES } from './piles/small-dino.ts';
import { SMALL_ALPHABET_PILES } from './piles/small-alphabet.ts';
import { MEDIUM_HANGUL_PILES } from './piles/medium-hangul.ts';
import { MEDIUM_BEANS_PILES } from './piles/medium-beans.ts';
import { MEDIUM_SNACK_PILES } from './piles/medium-snack.ts';
import { MEDIUM_VEHICLE_PILES } from './piles/medium-vehicle.ts';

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
  'small-dino': SMALL_DINO_PILES,
  'medium-forest': MEDIUM_FOREST_PILES,
  'large-dino': LARGE_DINO_PILES,
  'small-alphabet': SMALL_ALPHABET_PILES,
  'medium-hangul': MEDIUM_HANGUL_PILES,
  'medium-beans': MEDIUM_BEANS_PILES,
  'medium-snack': MEDIUM_SNACK_PILES,
  'medium-vehicle': MEDIUM_VEHICLE_PILES,
};
