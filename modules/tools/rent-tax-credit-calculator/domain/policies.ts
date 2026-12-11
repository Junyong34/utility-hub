export const RENT_TAX_CREDIT_POLICY = {
  effectiveFrom: '2026-01-01',
  year: 2026,
  checkedAt: '2026-12-11',
  grossSalaryLimit: 80_000_000,
  combinedIncomeLimit: 70_000_000,
  higherRateGrossSalaryLimit: 55_000_000,
  higherRateCombinedIncomeLimit: 45_000_000,
  ratePercent: 15,
  higherRatePercent: 17,
  rentLimit: 10_000_000,
  assessedValueLimit: 400_000_000,
  standardAreaLimit: 85,
  expandedAreaLimit: 100,
} as const;

export const RENT_TAX_CREDIT_SOURCES = {
  agency:
    'https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?mi=40613&cntntsId=239025',
  act: 'https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1018865797',
  decree:
    'https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lspttninfSeq=197589',
  cashReceipt:
    'https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=7800&mi=2473',
} as const;
