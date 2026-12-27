/**
 * 확률통계 6전략. 번호별 가중치와 추첨 규칙은
 * `modules/tools/lotto/domain/draw.ts`에 있고, 여기서는 저장된 회차를 연결한다.
 */
import { drawStrategyNumbers } from '@/modules/tools/lotto/public';
import { getLottoRoundResults } from '../round-data';
import type { ProbabilityStrategy } from '../types';

export function generateNumbersByStrategy(
  strategy: ProbabilityStrategy
): number[] {
  return drawStrategyNumbers(strategy, getLottoRoundResults());
}

const STRATEGY_DESCRIPTIONS: Record<ProbabilityStrategy, string> = {
  'high-frequency': '전체 회차에서 많이 나온 번호일수록 더 자주 뽑아 추천',
  'low-frequency': '전체 회차에서 적게 나온 번호일수록 더 자주 뽑아 추천',
  undrawn: '마지막으로 나온 지 오래된 번호일수록 더 자주 뽑아 추천',
  balanced: '홀짝 3:3, 다섯 번호대에서 하나 이상 나오게 추천',
  hot: '최근 10회차에서 많이 나온 번호일수록 더 자주 뽑아 추천',
  cold: '최근 30회차에서 적게 나온 번호일수록 더 자주 뽑아 추천',
};

export function getStrategyDescription(strategy: ProbabilityStrategy): string {
  return STRATEGY_DESCRIPTIONS[strategy];
}
