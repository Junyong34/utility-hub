export {
  PURCHASE_POLICY_REGISTRY,
  evaluatePolicyScope,
  type EvaluatePolicyScopeInput,
  type PolicyDomainId,
  type PolicyRegistryEntry,
  type PolicyScopeEvaluation,
  type PolicySourceLink,
} from './domain/policy-scope.ts';
export {
  buildPreCalcNotices,
  type InflowTiming,
  type PreCalcNotice,
  type PreCalcNoticeId,
  type PreCalcNoticeInput,
} from './domain/pre-calc-notices.ts';
export {
  SAMPLE_FEASIBILITY_INPUT,
  SCENARIO_PRESETS,
  calculatePurchaseReport,
  type DebtStatus,
  type MortgageLimitScenarioSummary,
  type PurchaseReportInput,
  type PurchaseReportResult,
  type ReportStatusBadge,
  type ReportStatusCode,
  type ScenarioPreset,
  type ScenarioPresetId,
  type ScenarioResult,
} from './domain/report.ts';
