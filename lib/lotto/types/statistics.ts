import type { LottoDrawStrategy } from '@/modules/tools/lotto/public';

export type ProbabilityStrategy = LottoDrawStrategy;

export interface NumberFrequency {
  number: number;
  count: number;
  rate: number;
  lastAppearance: number;
  consecutiveAbsence: number;
}

export interface OddEvenRatio {
  odd: number;
  even: number;
  ratio: string;
}

export interface RangeDistribution {
  range: string;
  count: number;
  rate: number;
  numbers: number[];
}

export interface CoOccurrenceData {
  pair: [number, number];
  count: number;
  rate: number;
}

export interface LottoStatistics {
  totalRounds: number;
  frequencyMap: Map<number, NumberFrequency>;
  mostFrequent: NumberFrequency[];
  leastFrequent: NumberFrequency[];
  averageSum: number;
  oddEvenDistribution: Map<string, number>;
  rangeDistribution: RangeDistribution[];
  topCoOccurrences: CoOccurrenceData[];
}

export interface NumberWeight {
  number: number;
  weight: number;
  breakdown: {
    frequencyWeight: number;
    recentWeight: number;
    coOccurrenceWeight: number;
    balanceWeight: number;
  };
}

export interface AIRecommendationConfig {
  frequencyRatio: number;
  recentRatio: number;
  coOccurrenceRatio: number;
  balanceRatio: number;
  recentWindow: number;
}

export type LottoStatsStrategy = 'ai' | ProbabilityStrategy;

export const LOTTO_STATS_STRATEGIES: LottoStatsStrategy[] = [
  'ai',
  'high-frequency',
  'low-frequency',
  'undrawn',
  'balanced',
  'hot',
  'cold',
];

export interface LottoStatsSummary {
  mostFrequent: number[];
  leastFrequent: number[];
  hotNumbers: number[];
  coldNumbers: number[];
  totalRounds: number;
}
