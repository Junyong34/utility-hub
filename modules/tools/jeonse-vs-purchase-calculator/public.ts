export { JEONSE_VS_PURCHASE_CALCULATOR_MANIFEST } from './domain/manifest.ts';
export {
  BREAK_EVEN_RANGE,
  DEFAULT_ASSUMPTIONS,
  DEFAULT_RATE_BASIS,
  JEONSE_LOAN_LIMIT_RATIO,
  REPAIR_GROWTH_PERCENT,
  STAY_YEARS,
  TAX_BASIS_YEAR,
  type ComparisonAssumptions,
} from './domain/assumptions.ts';
export {
  compareCosts,
  findBreakEvenRate,
  planFunding,
  type BreakEvenRate,
  type CostRow,
  type FundingPlan,
  type JeonseVsPurchaseInput,
  type LoanArea,
} from './domain/calculation.ts';
