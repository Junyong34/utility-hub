/**
 * 입주·이사 플래너 저장 형식 (localStorage·JSON 백업 공통).
 * 날짜는 모두 `yyyy-MM-dd` 문자열, 금액은 원 단위 0 이상 정수다.
 */

export const PLANNER_SCHEMA_VERSION = 1 as const;

export type PurchaseType = 'presale' | 'resale';

export type BalanceGroupId = 'total' | 'paid' | 'upcoming' | 'loan';

export interface BalanceItem {
  id: string;
  label: string;
  amount: number;
  /** 송금 정보는 ③ 앞으로 낼 금액에서만 입력한다. */
  bank: string;
  accountNumber: string;
  accountHolder: string;
  depositorName: string;
}

export type PaymentPayer = 'loan' | 'self';

export interface PaymentItem {
  id: string;
  label: string;
  bank: string;
  accountNumber: string;
  amount: number;
  /** 대출금에서 나가는 건(loan)인지 내 돈으로 내는 건(self)인지 */
  payer: PaymentPayer;
  confirmed: boolean;
  memo: string;
}

export type ScheduleCategoryId =
  | 'finance'
  | 'construction'
  | 'grout'
  | 'cleaning'
  | 'delivery'
  | 'moving';

export interface ScheduleEvent {
  id: string;
  title: string;
  category: ScheduleCategoryId;
  startDate: string;
  endDate: string;
  allDay: boolean;
  /** `HH:mm`, 하루 종일이면 빈 문자열 */
  startTime: string;
  vendor: string;
  memo: string;
  done: boolean;
}

export interface CostItem {
  id: string;
  label: string;
  estimated: number;
  actual: number;
  done: boolean;
  memo: string;
}

export type ChecklistStageId =
  | 'before-contract'
  | 'prepare'
  | 'moving-day'
  | 'after-move';

export interface ChecklistCustomItem {
  id: string;
  stageId: ChecklistStageId;
  label: string;
}

export interface PlannerState {
  version: typeof PLANNER_SCHEMA_VERSION;
  basics: {
    /** 동·호 등 보고서 머리에 쓰는 이름 (선택) */
    unitLabel: string;
    moveInDate: string;
    /** 잔금 납부일 = 대출 실행일 */
    balanceDate: string;
  };
  balance: {
    purchaseType: PurchaseType;
    groups: Record<BalanceGroupId, BalanceItem[]>;
  };
  payments: PaymentItem[];
  events: ScheduleEvent[];
  costs: CostItem[];
  checklist: {
    memo: string;
    completedIds: string[];
    customItems: ChecklistCustomItem[];
    /** 사용자가 목록에서 삭제한 기본 항목 id */
    hiddenIds: string[];
  };
  meta: {
    /** 기존 /tools/home-check URL 상태를 가져온 시각 (ISO) */
    legacyImportedAt: string;
  };
}
