import type { ProgressiveTaxBracket } from '../../../../shared/domain/progressive-tax.ts';

// 상속세 및 증여세법 제26조·제56조. 2027-01-01 시행 개정(법률 제22150호)에서 바뀌지 않았다.
export const GIFT_TAX_BRACKETS = [
  { from: 0, rate: 0.1 },
  { from: 100_000_000, rate: 0.2 },
  { from: 500_000_000, rate: 0.3 },
  { from: 1_000_000_000, rate: 0.4 },
  { from: 3_000_000_000, rate: 0.5 },
] as const satisfies readonly ProgressiveTaxBracket[];

export const GIFT_TAX_POLICY = {
  from: '2026-01-01',
  through: '2027-12-31',
  checkedAt: '2027-01-01',
  years: 10,
  aggregationMinimum: 10_000_000,
  taxMinimum: 500_000,
  basic: {
    parent: 50_000_000,
    grandparent: 50_000_000,
    exemptGrandparent: 50_000_000,
    spouse: 600_000_000,
    descendant: 50_000_000,
    relative: 10_000_000,
    other: 0,
  },
  minorLimit: 20_000_000,
  specialLimit: 100_000_000,
  specialFrom: '2024-01-01',
  surchargePercent: 30,
  minorSurchargePercent: 40,
  minorThreshold: 2_000_000_000,
  filingPercent: 3,
  filingMonths: 3,
} as const;
