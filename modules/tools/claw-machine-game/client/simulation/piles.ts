// pnpm settle-claw-piles로 만든 파일. 직접 고치지 않는다.
import type { MachineId } from '../../domain/machines.ts';
import type { DollPlacement } from './claw-simulation.ts';
import { SMALL_DINO_PILES } from './piles/small-dino.ts';
import { SMALL_PILES } from './piles/small.ts';
import { SMALL_ALPHABET_PILES } from './piles/small-alphabet.ts';
import { MEDIUM_HANGUL_PILES } from './piles/medium-hangul.ts';
import { MEDIUM_NUMBER_PILES } from './piles/medium-number.ts';
import { MEDIUM_PLUSH_PILES } from './piles/medium-plush.ts';
import { MEDIUM_BEANS_PILES } from './piles/medium-beans.ts';
import { MEDIUM_PILES } from './piles/medium.ts';
import { MEDIUM_SNACK_PILES } from './piles/medium-snack.ts';
import { MEDIUM_VEHICLE_PILES } from './piles/medium-vehicle.ts';
import { MEDIUM_FOREST_PILES } from './piles/medium-forest.ts';
import { LARGE_PILES } from './piles/large.ts';
import { LARGE_DINO_PILES } from './piles/large-dino.ts';

/** 기계와 인형 수마다 물리로 가라앉혀 둔 배치 */
export const PILES: Readonly<
  Record<
    MachineId,
    Readonly<Record<number, readonly (readonly DollPlacement[])[]>>
  >
> = {
  'small-dino': SMALL_DINO_PILES,
  small: SMALL_PILES,
  'small-alphabet': SMALL_ALPHABET_PILES,
  'medium-hangul': MEDIUM_HANGUL_PILES,
  'medium-number': MEDIUM_NUMBER_PILES,
  'medium-plush': MEDIUM_PLUSH_PILES,
  'medium-beans': MEDIUM_BEANS_PILES,
  medium: MEDIUM_PILES,
  'medium-snack': MEDIUM_SNACK_PILES,
  'medium-vehicle': MEDIUM_VEHICLE_PILES,
  'medium-forest': MEDIUM_FOREST_PILES,
  large: LARGE_PILES,
  'large-dino': LARGE_DINO_PILES,
};
