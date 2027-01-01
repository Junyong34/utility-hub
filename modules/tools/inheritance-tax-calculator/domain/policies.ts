// 상속세 및 증여세법 제13~28조, 제69조, 시행령 제9조, 민법 제1009조
// 법률 제22150호(2027-01-01 시행)는 이 계산에 쓰는 공제와 세율을 바꾸지 않았다.
// 가업상속공제(2027-07-01)와 상장주식 평가(2028-01-01) 개편은 지원 범위 밖이다.
export const INHERITANCE_TAX_POLICY = {
  from: '2026-01-01',
  through: '2027-12-31',
  checkedAt: '2027-01-01',
  basic: 200_000_000,
  perChild: 50_000_000,
  lumpSum: 500_000_000,
  spouseWeight: 1.5,
  spouseMinimum: 500_000_000,
  spouseMaximum: 3_000_000_000,
  funeralMinimum: 5_000_000,
  funeralMaximum: 10_000_000,
  burialMaximum: 5_000_000,
  financialMinimum: 20_000_000,
  financialRate: 0.2,
  financialMaximum: 200_000_000,
  homeMaximum: 600_000_000,
  giftAdjustmentThreshold: 500_000_000,
  minimumBase: 500_000,
  filingPercent: 3,
} as const;
