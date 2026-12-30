import {
  LOTTO_MBTI_OPTIONS,
  LOTTO_RECOMMEND_COUNT_OPTIONS,
  LOTTO_RECOMMEND_DEFAULTS,
  LOTTO_RECOMMEND_MODES,
  LOTTO_RECOMMEND_QUERY_KEYS,
} from './types';
import type { LottoRecommendCount, LottoRecommendMode } from './types';

export {
  LOTTO_MBTI_OPTIONS,
  LOTTO_RECOMMEND_COUNT_OPTIONS,
  LOTTO_RECOMMEND_DEFAULTS,
  LOTTO_RECOMMEND_MODES,
  LOTTO_RECOMMEND_QUERY_KEYS,
};
export type {
  LottoMbtiType,
  LottoRecommendCount,
  LottoRecommendMode,
} from './types';

const LOTTO_QUERY_GAME_SEPARATOR = '|';

const LOTTO_MIN_NUMBER = 1;
const LOTTO_MAX_NUMBER = 45;
const LOTTO_NUMBERS_PER_GAME = 6;
const LOTTO_MAX_GAMES_PER_SHARE = LOTTO_RECOMMEND_COUNT_OPTIONS.length;

/** URL에 들어온 mode 문자열이 허용 목록인지 검사 */
export function isLottoRecommendMode(
  value: string
): value is LottoRecommendMode {
  return LOTTO_RECOMMEND_MODES.includes(value as LottoRecommendMode);
}

/** 게임 수가 선택 가능한 값인지 확인한다. */
export function isLottoRecommendCount(
  value: number
): value is LottoRecommendCount {
  return LOTTO_RECOMMEND_COUNT_OPTIONS.includes(value as LottoRecommendCount);
}

/** 개별 게임 문자열(CSV: 6개 숫자)을 정렬·중복제거·범위 체크 후 파싱 */
export function parseLottoRecommendNumbers(
  value?: string | null
): number[] | null {
  if (!value) return null;

  const parts = value
    .split(',')
    .map(part => Number.parseInt(part.trim(), 10))
    .filter(part => Number.isInteger(part));

  if (parts.length !== LOTTO_NUMBERS_PER_GAME) return null;

  const unique = Array.from(new Set(parts));
  if (unique.length !== LOTTO_NUMBERS_PER_GAME) return null;

  const inRange = unique.every(
    num => num >= LOTTO_MIN_NUMBER && num <= LOTTO_MAX_NUMBER
  );
  if (!inRange) return null;

  return unique.sort((a, b) => a - b);
}

/** 개별 게임 배열을 CSV 문자열로 직렬화 */
export function formatLottoRecommendNumbersForQuery(
  numbers: number[]
): string | null {
  if (numbers.length !== LOTTO_NUMBERS_PER_GAME) return null;

  const unique = Array.from(new Set(numbers));
  if (unique.length !== LOTTO_NUMBERS_PER_GAME) return null;

  const inRange = unique.every(
    num => num >= LOTTO_MIN_NUMBER && num <= LOTTO_MAX_NUMBER
  );
  if (!inRange) return null;

  return [...unique].sort((a, b) => a - b).join(',');
}

/** 여러 게임을 파이프(`|`) 구분 문자열에서 게임 배열로 파싱 */
export function parseLottoRecommendGames(
  value?: string | null
): number[][] | null {
  if (!value) return null;

  const rawGames = value
    .split(LOTTO_QUERY_GAME_SEPARATOR)
    .map(game => game.trim())
    .filter(game => game.length > 0);

  if (rawGames.length === 0 || rawGames.length > LOTTO_MAX_GAMES_PER_SHARE) {
    return null;
  }

  const parsedGames: number[][] = [];

  for (const rawGame of rawGames) {
    const parsed = parseLottoRecommendNumbers(rawGame);
    if (!parsed) return null;
    parsedGames.push(parsed);
  }

  return parsedGames;
}

/** 여러 게임 배열을 파이프(`|`) 구분 문자열로 직렬화 */
export function formatLottoRecommendGamesForQuery(
  games: number[][]
): string | null {
  if (games.length === 0 || games.length > LOTTO_MAX_GAMES_PER_SHARE) {
    return null;
  }

  const serializedGames: string[] = [];

  for (const game of games) {
    const serialized = formatLottoRecommendNumbersForQuery(game);
    if (!serialized) return null;
    serializedGames.push(serialized);
  }

  return serializedGames.join(LOTTO_QUERY_GAME_SEPARATOR);
}
