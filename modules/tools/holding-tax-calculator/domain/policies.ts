import type { ProgressiveTaxBracket } from '../../../../shared/domain/progressive-tax.ts';

// 지방세법 제110~112조, 제115조, 제151조 및 시행령 제109조·제109조의2.
// 종합부동산세법 제8~10조·제16조 및 시행령 제2조의4·제4조의3·제5조.
// 농어촌특별세법 제5조 제1항 제8호.
export const HOLDING_TAX_POLICY = {
  from: '2026-01-01',
  through: '2026-12-31',
  checkedAt: '2026-12-13',
  assessmentDate: '2026-06-01',
  deadlines: ['2026-07-31', '2026-09-30', '2026-12-15'],
  propertyRate: 60,
  singleRatios: [
    { through: 300_000_000, percent: 43 },
    { through: 600_000_000, percent: 44 },
    { through: Infinity, percent: 45 },
  ],
  singleRateLimit: 900_000_000,
  baseGrowth: 5,
  urbanPerTenThousand: 14,
  educationRate: 20,
  localSingleBillLimit: 200_000,
  comprehensiveRate: 60,
  singleDeduction: 1_200_000_000,
  generalDeduction: 900_000_000,
  overlapPerThousand: 4,
  senior: [
    [70, 40],
    [65, 30],
    [60, 20],
  ],
  holding: [
    [15, 50],
    [10, 40],
    [5, 20],
  ],
  creditLimit: 80,
  capRate: 150,
  ruralRate: 20,
} as const;

export const PROPERTY_BRACKETS = [
  { from: 0, rate: 0.001 },
  { from: 60_000_000, rate: 0.0015 },
  { from: 150_000_000, rate: 0.0025 },
  { from: 300_000_000, rate: 0.004 },
] as const satisfies readonly ProgressiveTaxBracket[];
export const SINGLE_BRACKETS = [
  { from: 0, rate: 0.0005 },
  { from: 60_000_000, rate: 0.001 },
  { from: 150_000_000, rate: 0.002 },
  { from: 300_000_000, rate: 0.0035 },
] as const satisfies readonly ProgressiveTaxBracket[];
const common = [
  { from: 0, rate: 0.005 },
  { from: 300_000_000, rate: 0.007 },
  { from: 600_000_000, rate: 0.01 },
];
export const GENERAL_BRACKETS = [
  ...common,
  { from: 1_200_000_000, rate: 0.013 },
  { from: 2_500_000_000, rate: 0.015 },
  { from: 5_000_000_000, rate: 0.02 },
  { from: 9_400_000_000, rate: 0.027 },
] as const satisfies readonly ProgressiveTaxBracket[];
export const THREE_PLUS_BRACKETS = [
  ...common,
  { from: 1_200_000_000, rate: 0.02 },
  { from: 2_500_000_000, rate: 0.03 },
  { from: 5_000_000_000, rate: 0.04 },
  { from: 9_400_000_000, rate: 0.05 },
] as const satisfies readonly ProgressiveTaxBracket[];

// 지방세기본법 제24조. 7월 31일이 토요일이라 기한을 이월한다. 세액 정책과 분리한다.
export const HOLDING_TAX_SCHEDULE_2027 = {
  assessmentDate: '2027-06-01',
  deadlines: ['2027-08-02', '2027-09-30', '2027-12-15'],
} as const;
