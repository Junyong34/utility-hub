export { MORTGAGE_LIMIT_CALCULATOR_MANIFEST } from './domain/manifest.ts';
export {
  MORTGAGE_LIMIT_POLICY,
  MORTGAGE_POLICY_PERIODS,
  getMortgagePolicyFor,
  type MortgagePolicy,
  describeLtvRatios,
  describePriceCaps,
  getBlockingReasonLabel,
  getImprovementTip,
  getKstIsoDate,
  resolveLtvRatio,
  resolvePriceCapLimit,
  type BlockingReason,
  type MortgageIncomeCriterion,
  type MortgageLoanPreset,
} from './domain/policies.ts';
export {
  buildHomeBuyingFundsHandoffPath,
  calculateMortgageLimit,
  type HomeBuyingFundsHandoffQueryInput,
  type MortgageLimitInput,
  type MortgageLimitRepaymentMethod,
  type MortgageLimitResult,
} from './domain/calculation.ts';
