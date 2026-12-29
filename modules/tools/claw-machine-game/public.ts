export { DOLLS, DOLL_IDS } from './domain/dolls.ts';
export type {
  ColliderShape,
  DollId,
  DollSpec,
  Vector3Tuple,
} from './domain/dolls.ts';
export {
  DEFAULT_GRIP_POWER,
  GRIP_POWER_BONUS,
  MEDIUM_MACHINE,
  MISSES_BEFORE_BONUS,
  toMotorStiffness,
} from './domain/machines.ts';
export type { ChuteSpec, ClawSpec, MachineSpec } from './domain/machines.ts';
export { advancePhase, canAim, canPressDrop } from './domain/play-state.ts';
export type { PlayEvent, PlayPhase } from './domain/play-state.ts';
