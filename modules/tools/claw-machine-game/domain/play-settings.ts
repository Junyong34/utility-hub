import type { DifficultyId } from './difficulty.ts';

/** 기계에 넣을 수 있는 인형 수. 개수마다 미리 쌓아 둔 배치가 있다. */
export const DOLL_COUNTS = [6, 12, 18, 24] as const;

export type DollCount = (typeof DOLL_COUNTS)[number];

export interface PlaySettings {
  dollCount: DollCount;
  difficulty: DifficultyId;
  /** 집게가 내려갈 자리를 고리와 점선으로 보여 준다. */
  showsGuide: boolean;
}

export const DEFAULT_SETTINGS: PlaySettings = {
  dollCount: 18,
  difficulty: 'easy',
  showsGuide: true,
};

/** 가이드만 켜고 끌 때는 인형을 그대로 둔다. */
export function needsNewLayout(before: PlaySettings, after: PlaySettings) {
  return (
    before.dollCount !== after.dollCount ||
    before.difficulty !== after.difficulty
  );
}
