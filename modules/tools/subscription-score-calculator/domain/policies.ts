// 주택공급에 관한 규칙 제10조제6항, 별표 1. 현행 별표 적용 공고만 지원한다.
export const SCORE_POLICY = {
  from: '2026-11-24',
  through: '2026-12-31',
  checkedAt: '2026-12-12',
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
