export { MORTGAGE_REFINANCE_CALCULATOR_MANIFEST } from './domain/manifest.ts';
export {
  DEFAULT_REFINANCE_DRAFT,
  readRefinanceDraft,
  type RefinanceDraft,
  type RefinanceField,
} from './domain/draft.ts';
export {
  CLOSE_GAP_WON,
  COMPARISON_YEARS,
  FEE_YEARS,
  ONLINE_SWITCHING_MONTHS,
  checkLoanTimeline,
  compareRefinance,
  compareRepaymentTerms,
  estimateOriginalAmount,
  estimateSwitchingCosts,
  findRateCeiling,
  getExitFees,
  rankChoices,
  type CostMonth,
  type RefinanceChoice,
  type RefinanceComparison,
  type RefinanceInput,
  type RefinanceMethod,
  type SwitchingCosts,
  type TermOption,
  type TimelineStatus,
} from './domain/refinance.ts';
