export { CLAW_MACHINE_GAME_MANIFEST } from './domain/manifest.ts';
export { toMachineDirection } from './domain/aim-direction.ts';
export { STARTING_COINS } from './domain/coin-wallet.ts';
export { DOLLS, DOLL_IDS } from './domain/dolls.ts';
export {
  ALPHABET,
  ALPHABET_KEYS,
  DIGITS,
  DIGIT_KEYS,
  HANGUL,
  HANGUL_KEYS,
  ROUND_DIGITS,
  STROKE_RADIUS,
} from './domain/letters.ts';
export type {
  ColliderShape,
  DollId,
  DollSpec,
  Vector3Tuple,
} from './domain/dolls.ts';
export {
  AIM_SECONDS,
  DEFAULT_GRIP_POWER,
  GRIP_POWER_BONUS,
  MACHINES,
  MACHINE_IDS,
  MEDIUM_MACHINE,
  MISSES_BEFORE_BONUS,
  toMotorStiffness,
} from './domain/machines.ts';
export type {
  ChuteSpec,
  ClawSpec,
  MachineId,
  MachineSpec,
} from './domain/machines.ts';
export { advancePhase, canAim, canPressDrop } from './domain/play-state.ts';
export type { PlayEvent, PlayPhase } from './domain/play-state.ts';
export { DIFFICULTIES, DIFFICULTY_IDS } from './domain/difficulty.ts';
export type { DifficultyId, DifficultySpec } from './domain/difficulty.ts';
export { DEFAULT_SETTINGS, withMachine } from './domain/play-settings.ts';
export type { PlaySettings } from './domain/play-settings.ts';
export { countCaughtPlays, formatPlayLog } from './domain/play-log.ts';
export type { PlayRecord } from './domain/play-log.ts';
export { MISS_MESSAGES, explainMiss } from './domain/miss-reason.ts';
export type { GrabRecord, MissReason } from './domain/miss-reason.ts';
