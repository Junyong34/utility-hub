export const CAPITAL_GAINS_TAX_POLICY = {
  from: '2026-01-01',
  through: '2027-12-31',
  checkedAt: '2026-12-13',
  residenceFrom: '2017-08-03',
  reliefThrough: '2026-05-09',
  // 소득세법 시행령 제167조의3·제167조의10 경과조치
  transitionMonths: { standard: 4, extended: 6 },
  exemption: 1_200_000_000,
  basic: 2_500_000,
  short: [70, 60],
  twoHomes: 20,
  threeHomes: 30,
  // 소득세법 법률 제22151호 부칙 제14조제2항. 2026-05-10~12-31 양도분을 시행 후
  // 신고할 때의 중과율이며, 대상 주택은 시행령으로 정한다(2026-12-27 확인).
  lowerSurcharge: {
    filedFrom: '2027-01-01',
    twoHomes: 5,
    threeHomes: 10,
    source: 'https://www.law.go.kr/LSW/lsRvsDocInfoR.do?lsiSeq=292829',
  },
  // 소득세법 제103조제1항 단서·제104조제8항(2027-01-01 시행). 대상 주택을 정하는
  // 시행령이 나오기 전까지 두 경우의 세액은 계산하지 않는다.
  awaitingDecree: {
    from: '2027-01-01',
    longResidenceYears: 10,
    longResidenceMaxPrice: 3_000_000_000,
  },
  specialAnnual: 4,
  specialMaxYears: 10,
  ordinaryAnnual: 2,
  ordinaryMaxYears: 15,
  brackets: [
    { from: 0, rate: 0.06 },
    { from: 14_000_000, rate: 0.15 },
    { from: 50_000_000, rate: 0.24 },
    { from: 88_000_000, rate: 0.35 },
    { from: 150_000_000, rate: 0.38 },
    { from: 300_000_000, rate: 0.4 },
    { from: 500_000_000, rate: 0.42 },
    { from: 1_000_000_000, rate: 0.45 },
  ],
} as const;
