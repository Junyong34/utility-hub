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

// 중개보수 일반과세자 부가가치세율 (10%)
export const BROKERAGE_GENERAL_VAT_RATE = 0.1;

// 대한법무사협회 법무사 보수기준 소유권이전등기 기본보수 누진 구간 (2026-12-16 확인)
// - 과세표준액(시가표준액·실거래가 기준) 구간별 기본보수 + 초과액 만분율
// - 대행료·실비(거래신고·취득세신고·채권매입 대행 등) + 부가세 10% + 등기신청수수료(수입증지 1.5만원) 합산
export const LAWYER_FEE_BRACKETS = [
  { max: 50_000_000, base: 210_000, threshold: 0, per10000: 0 },
  { max: 100_000_000, base: 210_000, threshold: 50_000_000, per10000: 10 },
  { max: 300_000_000, base: 260_000, threshold: 100_000_000, per10000: 9 },
  { max: 500_000_000, base: 440_000, threshold: 300_000_000, per10000: 8 },
  { max: 1_000_000_000, base: 600_000, threshold: 500_000_000, per10000: 7 },
  { max: 2_000_000_000, base: 950_000, threshold: 1_000_000_000, per10000: 5 },
  {
    max: 20_000_000_000,
    base: 1_450_000,
    threshold: 2_000_000_000,
    per10000: 4,
  },
  { max: Infinity, base: 8_650_000, threshold: 20_000_000_000, per10000: 1 },
] as const;

export const LAWYER_AGENCY_AND_EXPENSE_FEE = 150_000;
export const LAWYER_VAT_RATE = 0.1;
export const COURT_REGISTRATION_STAMP_FEE = 15_000;

// 청소 비용 프리셋 (30평대 입주청소 시세 기준)
export const CLEANING_FEE_PRESETS = {
  none: 0,
  basic: 350_000,
  premium: 550_000,
} as const;

// 이사 비용 프리셋
export const MOVING_FEE_PRESETS = {
  small: 1_000_000,
  medium: 1_500_000,
  large: 2_000_000,
} as const;

// 인테리어 비용 프리셋 (30평대/전용 84㎡ 시공 범위별 정액 추정치)
export const INTERIOR_FEE_PRESETS = {
  none: 0,
  basic: 15_000_000, // 부분 시공 (도배·장판·필름 등)
  standard: 40_000_000, // 실속 올수리
  premium: 65_000_000, // 전체 리모델링
} as const;

// 관리비예치금 참고 범위 대표값 (자동 합산 기본값은 0원이며 참고 범위 안내용)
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
