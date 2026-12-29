export const DIFFICULTY_IDS = ['easy', 'normal', 'hard'] as const;

export type DifficultyId = (typeof DIFFICULTY_IDS)[number];

export interface DifficultySpec {
  id: DifficultyId;
  name: string;
  /** 고르기 전에 무엇이 다른지 알려 주는 말 */
  summary: string;
  /** 케이블이 흔들리는 정도(0~1) */
  sway: number;
}

/** 성공 확률은 건드리지 않는다. 집게를 옮길 때 케이블이 흔들리는 정도만 다르다. */
export const DIFFICULTIES: Readonly<Record<DifficultyId, DifficultySpec>> = {
  easy: {
    id: 'easy',
    name: '쉬움',
    summary: '집게가 흔들리지 않아요',
    sway: 0,
  },
  normal: {
    id: 'normal',
    name: '보통',
    summary: '집게가 조금 흔들려요',
    sway: 0.4,
  },
  hard: {
    id: 'hard',
    name: '어려움',
    summary: '집게가 크게 흔들려서 멈출 때까지 기다려야 해요',
    sway: 0.7,
  },
};
