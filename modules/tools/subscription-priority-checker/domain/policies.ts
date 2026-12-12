// 주택공급에 관한 규칙 제10조, 제27·28조, 별표 2 및 국토교통부령 제1391호 부칙 제4조
export const PRIORITY_POLICY = {
  from: '2026-07-01',
  through: '2026-12-31',
  checkedAt: '2026-12-12',
  zones: {
    regulated: { name: '투기과열지구·청약과열지역', months: 24, payments: 24 },
    capital: { name: '수도권 일반지역', months: 12, payments: 12 },
    other: { name: '비수도권 일반지역', months: 6, payments: 6 },
    shrinking: { name: '위축지역', months: 1, payments: 0 },
  },
  deposits: [
    { through: 85, seoulBusan: 300, metro: 250, other: 200 },
    { through: 102, seoulBusan: 600, metro: 400, other: 300 },
    { through: 135, seoulBusan: 1000, metro: 700, other: 400 },
    { through: Infinity, seoulBusan: 1500, metro: 1000, other: 500 },
  ],
  minPayment: 20_000,
  capChange: '2024-11',
  oldCap: 100000,
  cap: 250000,
} as const;
