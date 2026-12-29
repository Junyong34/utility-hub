import type { DifficultyId } from './difficulty.ts';

/** 기계에 넣을 수 있는 인형 수. 개수마다 미리 쌓아 둔 배치가 있다. */
export const DOLL_COUNTS = [4, 7, 12, 18] as const;

export type DollCount = (typeof DOLL_COUNTS)[number];

export interface PlaySettings {
  dollCount: DollCount;
  difficulty: DifficultyId;
}

export const DEFAULT_SETTINGS: PlaySettings = {
  dollCount: 12,
  difficulty: 'easy',
};
