export interface CommonExclusiveArea {
  squareMeters: number;
  label: string;
}

/** 분양 공고에서 자주 보이는 전용면적 예시 (㎡) */
export const COMMON_EXCLUSIVE_AREAS: readonly CommonExclusiveArea[] = [
  { squareMeters: 49, label: '49㎡' },
  { squareMeters: 59, label: '59㎡' },
  { squareMeters: 84, label: '84㎡' },
  { squareMeters: 114, label: '114㎡' },
];

/** 처음 열었을 때 보여주는 전용면적 (㎡) */
export const DEFAULT_EXCLUSIVE_AREA = '84';
