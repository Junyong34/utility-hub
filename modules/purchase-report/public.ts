export {
  buildCashflowTimeline,
  type CashflowEventDirection,
  type CashflowTimelineEvent,
  type CashflowTimelineInput,
  type CashflowTimelineResult,
  type CashflowTimelineStatus,
  type PurchaseScheduleInput,
} from './domain/cashflow-timeline.ts';
export {
  PURCHASE_POLICY_REGISTRY,
  evaluatePolicyScope,
  type DisposalPlan,
  type EvaluatePolicyScopeInput,
  type PolicyDomainId,
  type PolicyRegistryEntry,
  type PolicyScopeEvaluation,
  type PolicySourceLink,
} from './domain/policy-scope.ts';
export {
  evaluateExistingDebt,
  type DebtStatus,
  type ExistingDebtEvaluation,
  type ExistingDebtInput,
} from './domain/existing-debt.ts';
export {
  resolveExpectedInflow,
  type ExpectedInflowResolution,
  type ExpectedInflowStatus,
  type InflowTiming,
  type ResolveExpectedInflowInput,
} from './domain/expected-inflow.ts';
export {
  buildPreCalcNotices,
  type PreCalcNotice,
  type PreCalcNoticeId,
  type PreCalcNoticeInput,
} from './domain/pre-calc-notices.ts';
export {
  SAMPLE_FEASIBILITY_INPUT,
  SCENARIO_PRESETS,
  calculatePurchaseReport,
  type LoanScheduleRow,
  type MaxLimitComparisonSummary,
  type MortgageLimitScenarioSummary,
  type PurchaseReportInput,
  type PurchaseReportResult,
  type ReportStatusBadge,
  type ReportStatusCode,
  type ScenarioPreset,
  type ScenarioPresetId,
  type ScenarioResult,
} from './domain/report.ts';
