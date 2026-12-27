export const RENT_TAX_CREDIT_POLICY = {
  // 새해 초에는 지난해 낸 월세를 정산하므로 기본 연도는 2026년을 유지한다.
  defaultYear: 2026,
  checkedAt: '2026-12-27',
  // 조세특례제한법 법률 제22152호: 시행(2027-01-01) 전에 낸 월세는 종전 한도를
  // 쓰고(부칙 제55조), 청년은 2027~2029년에 낸 월세에 17%를 적용한다.
  // 청년의 범위를 정하는 시행령은 아직 확인되지 않았다.
  years: {
    2026: { rentLimit: 10_000_000, youthHigherRate: false },
    2027: { rentLimit: 14_000_000, youthHigherRate: true },
  },
  grossSalaryLimit: 80_000_000,
  combinedIncomeLimit: 70_000_000,
  higherRateGrossSalaryLimit: 55_000_000,
  higherRateCombinedIncomeLimit: 45_000_000,
  ratePercent: 15,
  higherRatePercent: 17,
  assessedValueLimit: 400_000_000,
  standardAreaLimit: 85,
  expandedAreaLimit: 100,
} as const;

export type RentTaxCreditYear = keyof typeof RENT_TAX_CREDIT_POLICY.years;

export function isRentTaxCreditYear(year: number): year is RentTaxCreditYear {
  return Object.hasOwn(RENT_TAX_CREDIT_POLICY.years, year);
}

export const RENT_TAX_CREDIT_SOURCES = {
  agency:
    'https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?mi=40613&cntntsId=239025',
  act: 'https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1018865797',
  amendment: 'https://www.law.go.kr/LSW/lsRvsDocInfoR.do?lsiSeq=292831',
  decree:
    'https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lspttninfSeq=197589',
  cashReceipt:
    'https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=7800&mi=2473',
} as const;
