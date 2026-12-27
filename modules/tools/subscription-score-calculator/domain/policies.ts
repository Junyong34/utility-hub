// 주택공급에 관한 규칙 제10조제6항, 별표 1. 현행 별표 적용 공고만 지원한다.
// 국토교통부령 제1635호 중 직계존속 3년 요건 등은 2027-11-24 이후 공고부터 적용된다. 종료일을 그 뒤로 늘리려면 계산을 먼저 고친다.
export const SCORE_POLICY = {
  from: '2026-11-24',
  through: '2027-06-30',
  checkedAt: '2026-12-27',
  adultAge: 19,
  marriageAge: 18,
  housingAge: 30,
  housingPoints: 2,
  familyPoints: 5,
  minorChange: '2024-01-01',
  priorMinorYears: 2,
  minorYears: 5,
  maxAccount: 17,
  maxHousing: 32,
  maxFamily: 35,
  accountMonths: [6, ...Array.from({ length: 15 }, (_, i) => (i + 1) * 12)],
  spouseMonths: [12, 24],
} as const;
