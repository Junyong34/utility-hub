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

/** 성공 확률은 건드리지 않는다. 인형이 놓인 모양과 케이블 흔들림만 다르다. */
export const DIFFICULTIES: Readonly<Record<DifficultyId, DifficultySpec>> = {
  easy: {
    id: 'easy',
    name: '쉬움',
    summary: '인형 4개가 떨어져 있어요',
    sway: 0,
  },
  normal: {
    id: 'normal',
    name: '보통',
    summary: '인형 7개가 붙어 있어요',
    sway: 0.4,
  },
  hard: {
    id: 'hard',
    name: '어려움',
    summary: '인형 12개가 쌓였고 집게가 흔들려요',
    sway: 0.5,
  },
};
