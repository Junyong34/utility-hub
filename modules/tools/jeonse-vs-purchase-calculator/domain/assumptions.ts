import { HOLDING_TAX_POLICY } from '../../holding-tax-calculator/public.ts';

/** 화면에서 고칠 수 있는 계산 가정. 모두 연 %이고 보증금 인상률만 2년마다 적용한다. */
export interface ComparisonAssumptions {
  jeonseLoanRatePercent: number;
  /** 세금을 뗀 저축 수익률 */
  savingsRatePercent: number;
  depositGrowthPercent: number;
  /** 산 가격에 대한 첫해 수선비 비율 */
  repairPercent: number;
  /** 공시가격이 시세에서 차지하는 비율 */
  assessedPricePercent: number;
}

/**
 * 한국은행 「2026년 10월 금융기관 가중평균금리」 신규취급액 기준.
 * 원문 대신 이를 전한 보도 두 곳의 숫자가 같은 것을 확인했다(2026-12-27).
 * https://www.nocutnews.co.kr/news/6612343
 * https://economist.co.kr/article/view/ecn202611250037
 */
export const DEFAULT_RATE_BASIS = {
  month: '2026년 10월',
  mortgagePercent: 4.98,
  jeonseLoanPercent: 4.63,
  /** 이자소득세 15.4%를 떼면 약 3.0% */
  depositPercent: 3.56,
} as const;

export const DEFAULT_ASSUMPTIONS: ComparisonAssumptions = {
  jeonseLoanRatePercent: DEFAULT_RATE_BASIS.jeonseLoanPercent,
  savingsRatePercent: 3,
  // 주택임대차보호법 제7조와 시행령 제8조의 갱신 때 상한이며 전망이 아니다.
  depositGrowthPercent: 5,
  // 2021년 연구의 설문 평균. https://koreascience.kr/article/JAKO202115153135355.page
  repairPercent: 0.25,
  // 9억 원 미만 공동주택의 2026년 현실화율 보도 기준.
  assessedPricePercent: 68.1,
};

/** 근거 자료가 없어 정한 설계 가정이다. */
export const REPAIR_GROWTH_PERCENT = 2;
export const JEONSE_LOAN_LIMIT_RATIO = 0.8;
export const RENEWAL_YEARS = 2;
export const MORTGAGE_TERM_MONTHS = 360;
export const STAY_YEARS = { min: 2, max: 20, initial: 10 } as const;
export const BREAK_EVEN_RANGE = { min: -20, max: 30 } as const;

/** 앞으로 낼 세금도 이 해의 기준이 이어진다고 보고 계산한다. */
export const TAX_BASIS_YEAR = Number(
  HOLDING_TAX_POLICY.assessmentDate.slice(0, 4)
);
