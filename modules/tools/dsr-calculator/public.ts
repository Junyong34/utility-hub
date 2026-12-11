export { DSR_CALCULATOR_MANIFEST } from './domain/manifest.ts';
export {
  calculateAnnualDebtService,
  calculateDsrSummary,
  estimateMaxNewLoanAmount,
  resolveDsrPolicy,
  solveMaxPrincipalByDsr,
} from './domain/calculation.ts';
export {
  DSR_POLICY_PRESETS,
  getDsrPolicyFor,
  getDsrPolicyPreset,
  getDsrPolicyVersions,
  getKstIsoDate,
} from './domain/policies.ts';
export type {
  AnnualDebtService,
  DsrCalculationInput,
  DsrCalculationResult,
  DsrLenderGroup,
  DsrLoanInput,
  DsrLoanType,
  DsrPolicyContext,
  DsrPolicyPreset,
  DsrPolicySelection,
  DsrPolicyVersion,
  DsrRateType,
  DsrRegionType,
  MaxLoanEstimate,
  MaxPrincipalByDsr,
  ResolvedDsrPolicy,
} from './domain/types.ts';
