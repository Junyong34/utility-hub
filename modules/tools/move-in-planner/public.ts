export { calculateMovingBudgetSummary } from './domain/calculation.ts';
export {
  formatAmountInputValue,
  formatCurrencyToKoreanUnits,
  parseAmountInput,
} from './domain/formatting.ts';
export {
  createDefaultMovingBudgetState,
  MOVING_BUDGET_TEMPLATE_GROUPS,
  MOVING_BUDGET_TEMPLATE_ITEMS,
} from './domain/templates.ts';
export {
  parseAssetsFromQuery,
  parseChecklistProgressFromQuery,
  parseCustomItemsFromQuery,
  parseTemplateItemsFromQuery,
  serializeAssetsForQuery,
  serializeChecklistProgressForQuery,
  serializeCustomItemsForQuery,
  serializeTemplateItemsForQuery,
} from './domain/url-state.ts';
export type {
  MovingBudgetAssetId,
  MovingBudgetAssets,
  MovingBudgetChartDatum,
  MovingBudgetComparisonDatum,
  MovingBudgetCustomItem,
  MovingBudgetGroupId,
  MovingBudgetGroupSummary,
  MovingBudgetState,
  MovingBudgetSummary,
  MovingBudgetTemplateGroupDefinition,
  MovingBudgetTemplateItemDefinition,
  MovingBudgetTemplateItemState,
} from './domain/types.ts';

// ---------------------------------------------------------------------------
// 입주·이사 플래너
// ---------------------------------------------------------------------------

export {
  MOVING_CHECKLIST_STAGES,
  CHECKLIST_STAGE_IDS,
  isChecklistStageId,
} from './domain/checklist-template.ts';
export type {
  ChecklistTemplateItem,
  ChecklistTemplateStage,
} from './domain/checklist-template.ts';
export { PLANNER_SCHEMA_VERSION } from './domain/planner-types.ts';
export type {
  BalanceGroupId,
  BalanceItem,
  ChecklistCustomItem,
  ChecklistStageId,
  CostItem,
  PaymentItem,
  PaymentPayer,
  PlannerState,
  PurchaseType,
  ScheduleCategoryId,
  ScheduleEvent,
} from './domain/planner-types.ts';
export {
  BALANCE_GROUP_IDS,
  CHECKLIST_MEMO_MAX_LENGTH,
  PLANNER_EXPORT_FORMAT,
  PLANNER_STORAGE_KEY,
  createBalanceItem,
  createBalanceTemplate,
  createEmptyPlannerState,
  createPlannerExport,
  hasBalanceInput,
  hasTransferDetails,
  isPlannerStateEmpty,
  normalizeAmount,
  parsePlannerJson,
  parsePlannerState,
} from './domain/planner-state.ts';
export type {
  PlannerExportFile,
  PlannerParseResult,
} from './domain/planner-state.ts';
export {
  BALANCE_GROUPS,
  buildBalanceChartData,
  calculateBalanceSummary,
  calculatePaymentShares,
  moveItem,
  summarizePayments,
} from './domain/balance.ts';
export type {
  BalanceChartDatum,
  BalanceGroupDefinition,
  BalanceSummary,
  PaymentShares,
  PaymentSummary,
} from './domain/balance.ts';
export {
  PLANNER_BANK_OPTIONS,
  filterPlannerBanks,
  getBankChoice,
  getBankSymbolCode,
} from './domain/banks.ts';
export type { BankChoice } from './domain/banks.ts';
export { COST_QUICK_ADD_LABELS, summarizeCosts } from './domain/costs.ts';
export type { CostSummary } from './domain/costs.ts';
export {
  addPermitTodos,
  calculateChecklistProgress,
  pickNextTodos,
  removeChecklistItem,
  restoreChecklistItems,
  toggleChecklistId,
} from './domain/checklist.ts';
export type {
  ChecklistEntry,
  ChecklistProgress,
  StageProgress,
  StageStatus,
} from './domain/checklist.ts';
export {
  SCHEDULE_CATEGORIES,
  SCHEDULE_CATEGORY_IDS,
  SCHEDULE_QUICK_PICKS,
  buildCategoryFlow,
  buildMonthGrid,
  buildTimeline,
  buildWeekDays,
  findOverlapDays,
  findOverlappingEvents,
  getEventDays,
  getNextEntry,
  getScheduleCategoryLabel,
  getUpcomingEntries,
  groupEntriesByDate,
  isScheduleCategoryId,
  summarizeDayCell,
} from './domain/schedule.ts';
export type {
  CalendarDay,
  DayCellSummary,
  FlowStep,
  FlowStepStatus,
  OverlapDay,
  ScheduleCategoryDefinition,
  ScheduleQuickPick,
  TimelineEntry,
  TimelineSource,
} from './domain/schedule.ts';
export {
  addDaysToKey,
  calculateDday,
  formatDateRange,
  formatDday,
  formatFullDate,
  formatShortDate,
  isDateKey,
  toDateKey,
} from './domain/dates.ts';
export type { DateKey } from './domain/dates.ts';
export { maskAccountNumber } from './domain/masking.ts';
export type { AccountDisplayMode } from './domain/masking.ts';
export {
  LEGACY_QUERY_KEYS,
  hasLegacyQuery,
  migrateLegacyBudgetState,
  readLegacyQuery,
} from './domain/legacy-migration.ts';
export type { LegacyQuery } from './domain/legacy-migration.ts';
export { buildDashboardSummary } from './domain/dashboard.ts';
export type { DashboardSummary } from './domain/dashboard.ts';
export {
  NECESSARY_EXPENSE_SOURCE,
  classifyNecessaryExpense,
} from './domain/necessary-expense.ts';
export type {
  NecessaryExpenseCategory,
  NecessaryExpenseClassification,
} from './domain/necessary-expense.ts';
export { applyPlannerHandoff } from './domain/planner-handoff.ts';
export type {
  ApplyPlannerHandoffResult,
  PlannerHandoffCostInput,
  PlannerHandoffInput,
  PlannerHandoffScheduleInput,
} from './domain/planner-handoff.ts';
