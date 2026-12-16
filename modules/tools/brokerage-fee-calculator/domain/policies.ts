import { BROKERAGE_FEE_RATES } from '../../home-buying-funds-calculator/public.ts';

export interface BrokerageRateTierRow {
  label: string;
  ratePercent: number;
  limit: number | null;
}

/**
 * 주택 중개보수 상한요율 및 월세 환산·부가가치세 정책.
 *
 * - 매매·임대차 상한요율 및 월세 환산(보증금 + 월세×100, 5천만원 미만 ×70):
 *   「공인중개사법 시행규칙」 [별표 1] 주택의 중개보수 상한요율(제20조제1항 관련)
 *   「서울특별시 주택 중개보수 등에 관한 조례」
 * - 부가가치세: 일반과세자 10% 별도, 연 매출 4,800만원 미만 납부면제 간이과세자 0%,
 *   세금계산서 발급 가능 간이과세자는 업종별 부가가치율(40% × 10% ≈ 실질 4%) 구조 (부가가치세법 제63조·시행령 제111조)
 */
export const BROKERAGE_FEE_POLICY = {
  checkedAt: '2026-12-11',
  generalVatRatePercent: 10,
  monthlyConversionThreshold: 50_000_000,
  monthlyConversionDefaultMultiplier: 100,
  monthlyConversionLowMultiplier: 70,
  saleRateTiers: BROKERAGE_FEE_RATES.map(tier => ({
    below: tier.below,
    ratePercent: tier.perMille / 10,
    limit: tier.limit,
  })),
  rentalRateRows: [
    { label: '5천만원 미만', ratePercent: 0.5, limit: 200_000 },
    { label: '5천만원 이상 ~ 1억원 미만', ratePercent: 0.4, limit: 300_000 },
    { label: '1억원 이상 ~ 6억원 미만', ratePercent: 0.3, limit: null },
    { label: '6억원 이상 ~ 12억원 미만', ratePercent: 0.4, limit: null },
    { label: '12억원 이상 ~ 15억원 미만', ratePercent: 0.5, limit: null },
    { label: '15억원 이상', ratePercent: 0.6, limit: null },
  ] as readonly BrokerageRateTierRow[],
  sources: [
    {
      label: '공인중개사법 시행규칙 [별표 1]',
      url: 'https://www.law.go.kr/법령/공인중개사법시행규칙',
    },
    {
      label: '서울특별시 주택 중개보수 등에 관한 조례',
      url: 'https://land.seoul.go.kr/land/broker/brokerageCommission.do',
    },
  ],
} as const;
