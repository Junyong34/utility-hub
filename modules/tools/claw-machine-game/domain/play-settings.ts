import type { DifficultyId } from './difficulty.ts';
import { MACHINES, type MachineId } from './machines.ts';

export interface PlaySettings {
  machine: MachineId;
  /** 기계마다 고를 수 있는 수가 다르다. */
  dollCount: number;
  difficulty: DifficultyId;
  /** 집게가 내려갈 자리를 고리와 점선으로 보여 준다. */
  showsGuide: boolean;
}

export const DEFAULT_SETTINGS: PlaySettings = {
  machine: 'medium',
  dollCount: MACHINES.medium.defaultDollCount,
  difficulty: 'easy',
  showsGuide: true,
};

/** 기계를 바꾸면 그 기계의 처음 인형 수로 돌아간다. */
export function withMachine(
  settings: PlaySettings,
  machine: MachineId
): PlaySettings {
  if (settings.machine === machine) return settings;
  return {
    ...settings,
    machine,
    dollCount: MACHINES[machine].defaultDollCount,
  };
}

/** 가이드만 켜고 끌 때는 인형을 그대로 둔다. */
export function needsNewLayout(before: PlaySettings, after: PlaySettings) {
  return (
    before.machine !== after.machine ||
    before.dollCount !== after.dollCount ||
    before.difficulty !== after.difficulty
  );
}
