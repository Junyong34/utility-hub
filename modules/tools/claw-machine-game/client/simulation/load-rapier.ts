import type { RapierModule } from './claw-simulation.ts';

let loading: Promise<RapierModule> | null = null;

/** 물리 엔진은 약 1.1MB(gzip)라 게임을 시작할 때 한 번만 받는다. */
export function loadRapier(): Promise<RapierModule> {
  loading ??= import('@dimforge/rapier3d-compat')
    .then(async ({ default: rapier }) => {
      await rapier.init();
      return rapier;
    })
    .catch(error => {
      loading = null;
      throw error;
    });
  return loading;
}
