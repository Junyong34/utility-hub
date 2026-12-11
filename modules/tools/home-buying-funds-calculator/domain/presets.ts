/**
 * 주택 매수 필요자금 계산기 프리셋 및 상수
 */

export const DEFAULT_DOWN_PAYMENT_RATIO = 10; // 계약금 10%

export const DEFAULT_CONTINGENCY_RATIO = 5; // 예비비 5%

export const DEFAULT_STANDARD_PRICE_RATIO = 0.7; // 시가표준액 70%

// 주택 매매 중개보수 상한요율 (2026-12-11 확인)
// 근거: 서울특별시 주택중개보수 등에 관한 조례 별표1(2021-12-30 시행), 서울부동산정보광장
// https://land.seoul.go.kr/land/broker/brokerageCommission.do
// 각 구간은 `below` 미만까지 적용한다. 요율은 부동소수점 오차를 피하려고 천분율(perMille)로 둔다.
// 부가가치세(일반과세자 10%)는 포함하지 않는다.
export const BROKERAGE_FEE_RATES = [
  { below: 50_000_000, perMille: 6, limit: 250_000 },
  { below: 200_000_000, perMille: 5, limit: 800_000 },
  { below: 900_000_000, perMille: 4, limit: null },
  { below: 1_200_000_000, perMille: 5, limit: null },
  { below: 1_500_000_000, perMille: 6, limit: null },
  { below: Infinity, perMille: 7, limit: null },
] as const;

// 법무사 비용 프리셋 (매매가 구간별)
export const LAWYER_FEE_PRESETS = [
  { max: 100_000_000, fee: 500_000 },
  { max: 300_000_000, fee: 700_000 },
  { max: 500_000_000, fee: 1_000_000 },
  { max: Infinity, fee: 1_500_000 },
] as const;

// 청소 비용 프리셋
export const CLEANING_FEE_PRESETS = {
  none: 0,
  basic: 200_000,
  premium: 500_000,
} as const;

// 이사 비용 프리셋
export const MOVING_FEE_PRESETS = {
  small: 1_000_000,
  medium: 1_500_000,
  large: 2_000_000,
} as const;

// 인테리어 비용 프리셋 (매매가 대비 비율)
export const INTERIOR_FEE_PRESETS = {
  none: 0,
  basic: 0.05, // 5%
  standard: 0.1, // 10%
  premium: 0.15, // 15%
} as const;

// 국민주택채권 매입 요율 (지역별)
export const NATIONAL_HOUSING_BOND_RATES = {
  seoul: 0.015, // 1.5%
  other: 0.01, // 1.0%
} as const;

// 국민주택채권 할인율 (즉시 매각 시)
export const NATIONAL_HOUSING_BOND_DISCOUNT_RATE = 0.1; // 10% 할인

// 관리비예치금 프리셋
export const MANAGEMENT_DEPOSIT_DEFAULT = 300_000; // 30만원

// 인지세 세액 (「인지세법」 제3조제1항제1호·제2호, 2026-12-11 확인)
// 각 구간은 `max` 이하까지 적용한다. 금액은 문서 1통 전체 세액이다.
// - 금전소비대차(대출 약정): 5천만원 이하 비과세(제6조제8호), 은행·고객 50%씩 부담
// - 주택 소유권 이전(매매계약서): 1억원 이하 비과세(제6조제5호), 매도·매수인 통상 절반씩 부담
export const STAMP_TAX_RATES = [
  { max: 50_000_000, tax: 0 },
  { max: 100_000_000, tax: 70_000 },
  { max: 1_000_000_000, tax: 150_000 },
  { max: Infinity, tax: 350_000 },
] as const;

export const CONTRACT_STAMP_TAX_RATES = [
  { max: 100_000_000, tax: 0 },
  { max: 1_000_000_000, tax: 150_000 },
  { max: Infinity, tax: 350_000 },
] as const;

// 매수인이 부담하는 인지세 비율 (대출: 은행과 반분, 매매계약서: 매도인과 관행상 반분)
export const BUYER_STAMP_TAX_SHARE = 0.5;
