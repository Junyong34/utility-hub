export { CLAW_MACHINE_GAME_MANIFEST } from './domain/manifest.ts';
export { toMachineDirection } from './domain/aim-direction.ts';
export {
  STARTING_COINS,
  refillForTrial,
  refundOnLeave,
  spendCoin,
} from './domain/coins.ts';
export { DOLLS, DOLL_IDS } from './domain/dolls.ts';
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
  MEDIUM_MACHINE,
  MISSES_BEFORE_BONUS,
  toMotorStiffness,
} from './domain/machines.ts';
export type { ChuteSpec, ClawSpec, MachineSpec } from './domain/machines.ts';
export { advancePhase, canAim, canPressDrop } from './domain/play-state.ts';
export type { PlayEvent, PlayPhase } from './domain/play-state.ts';
export { DIFFICULTIES, DIFFICULTY_IDS } from './domain/difficulty.ts';
export type { DifficultyId, DifficultySpec } from './domain/difficulty.ts';
export { DEFAULT_SETTINGS, DOLL_COUNTS } from './domain/play-settings.ts';
export type { DollCount, PlaySettings } from './domain/play-settings.ts';
export { countCaughtPlays, formatPlayLog } from './domain/play-log.ts';
export type { PlayRecord } from './domain/play-log.ts';
export { MISS_MESSAGES, explainMiss } from './domain/miss-reason.ts';
export type { GrabRecord, MissReason } from './domain/miss-reason.ts';
