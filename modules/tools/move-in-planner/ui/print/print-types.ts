import type {
  AccountDisplayMode,
  BalanceSummary,
  ChecklistProgress,
  CostItem,
  CostSummary,
  OverlapDay,
  PaymentItem,
  PaymentSummary,
  PlannerState,
  TimelineEntry,
} from '../../public';

export interface PrintOptions {
  accountMode: AccountDisplayMode;
  hideCompleted: boolean;
  remainingOnly: boolean;
}

export interface PrintReportData {
  unitLabel: string;
  printedOn: string;
  basics: PlannerState['basics'];
  balanceGroups: PlannerState['balance']['groups'];
  balance: BalanceSummary;
  totalCashNeeded: number;
  balanceDday: number | null;
  moveInDday: number | null;
  payments: PaymentItem[];
  paymentSummary: PaymentSummary;
  costs: CostItem[];
  costSummary: CostSummary;
  timeline: TimelineEntry[];
  totalTimelineCount: number;
  remainingTimelineCount: number;
  overlapDays: OverlapDay[];
  checklist: ChecklistProgress;
  checklistMemo: string;
}
