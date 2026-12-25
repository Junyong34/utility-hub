import { isChecklistStageId } from './checklist-template.ts';
import { isDateKey } from './dates.ts';
import { isScheduleCategoryId } from './schedule.ts';
import {
  PLANNER_SCHEMA_VERSION,
  type BalanceGroupId,
  type BalanceItem,
  type ChecklistCustomItem,
  type CostItem,
  type PaymentItem,
  type PlannerState,
  type PurchaseType,
  type ScheduleEvent,
} from './planner-types.ts';

export const PLANNER_STORAGE_KEY = 'zento:move-in-planner';
export const PLANNER_EXPORT_FORMAT = 'zento.move-in-planner';
export const CHECKLIST_MEMO_MAX_LENGTH = 2_000;

export const BALANCE_GROUP_IDS: readonly BalanceGroupId[] = [
  'total',
  'paid',
  'upcoming',
  'loan',
];

const BALANCE_TEMPLATE_LABELS: Record<
  PurchaseType,
  Record<BalanceGroupId, string[]>
> = {
  presale: {
    total: ['분양가', '옵션'],
    paid: ['계약금', '중도금'],
    upcoming: ['분양 잔금', '중도금 대출 상환'],
    loan: ['집단대출(잔금대출)'],
  },
  resale: {
    total: ['매매가'],
    paid: ['계약금', '중도금'],
    upcoming: ['잔금'],
    loan: ['주택담보대출'],
  },
};

export function createBalanceItem(id: string, label = ''): BalanceItem {
  return {
    id,
    label,
    amount: 0,
    bank: '',
    accountNumber: '',
    accountHolder: '',
    depositorName: '',
  };
}

export function createBalanceTemplate(
  purchaseType: PurchaseType
): Record<BalanceGroupId, BalanceItem[]> {
  const labels = BALANCE_TEMPLATE_LABELS[purchaseType];

  const toItems = (groupId: BalanceGroupId) =>
    labels[groupId].map((label, index) =>
      createBalanceItem(`${groupId}-${index + 1}`, label)
    );

  return {
    total: toItems('total'),
    paid: toItems('paid'),
    upcoming: toItems('upcoming'),
    loan: toItems('loan'),
  };
}

export function createEmptyPlannerState(): PlannerState {
  return {
    version: PLANNER_SCHEMA_VERSION,
    basics: { unitLabel: '', moveInDate: '', balanceDate: '' },
    balance: {
      purchaseType: 'presale',
      groups: createBalanceTemplate('presale'),
    },
    payments: [],
    events: [],
    costs: [],
    checklist: { memo: '', completedIds: [], customItems: [], hiddenIds: [] },
    meta: { legacyImportedAt: '' },
  };
}

export function hasTransferDetails(item: BalanceItem): boolean {
  return Boolean(
    item.bank ||
    item.accountNumber ||
    item.accountHolder.trim() ||
    item.depositorName.trim()
  );
}

/** 잔금 항목에 금액이나 송금 정보를 입력했는지 */
export function hasBalanceInput(
  groups: PlannerState['balance']['groups']
): boolean {
  return BALANCE_GROUP_IDS.some(groupId =>
    groups[groupId].some(item => item.amount > 0 || hasTransferDetails(item))
  );
}

/** 사용자가 아무것도 입력하지 않은 상태인지 (기존 데이터 가져오기 판단용) */
export function isPlannerStateEmpty(state: PlannerState): boolean {
  return (
    !state.basics.moveInDate &&
    !state.basics.balanceDate &&
    !state.basics.unitLabel &&
    !hasBalanceInput(state.balance.groups) &&
    state.payments.length === 0 &&
    state.events.length === 0 &&
    state.costs.length === 0 &&
    !state.checklist.memo.trim() &&
    state.checklist.completedIds.length === 0 &&
    state.checklist.customItems.length === 0 &&
    state.checklist.hiddenIds.length === 0
  );
}

// ---------------------------------------------------------------------------
// 검증·정규화
// ---------------------------------------------------------------------------

const TIME_PATTERN = /^\d{2}:\d{2}$/;
const MAX_TEXT_LENGTH = 200;
const MAX_ITEMS = 300;

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toText(value: unknown, maxLength = MAX_TEXT_LENGTH): string {
  return typeof value === 'string' ? value.slice(0, maxLength) : '';
}

function toDate(value: unknown): string {
  return isDateKey(value) ? value : '';
}

function toTime(value: unknown): string {
  return typeof value === 'string' && TIME_PATTERN.test(value) ? value : '';
}

export function normalizeAmount(value: unknown): number {
  const numeric = typeof value === 'number' ? value : Number(value);

  if (!Number.isFinite(numeric) || numeric < 0) {
    return 0;
  }

  return Math.min(Math.floor(numeric), Number.MAX_SAFE_INTEGER);
}

function toId(value: unknown, fallback: string): string {
  const text = toText(value, 64);
  return text.length > 0 ? text : fallback;
}

function toArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value.slice(0, MAX_ITEMS) : [];
}

function toUniqueIds(value: unknown): string[] {
  return [
    ...new Set(
      toArray(value).filter(
        (id): id is string => typeof id === 'string' && id.length <= 64
      )
    ),
  ];
}

function normalizeBalanceItems(value: unknown, prefix: string): BalanceItem[] {
  return toArray(value)
    .filter(isRecord)
    .map((item, index) => ({
      id: toId(item.id, `${prefix}-${index + 1}`),
      label: toText(item.label),
      amount: normalizeAmount(item.amount),
      bank: toText(item.bank, 60),
      accountNumber: toText(item.accountNumber, 40),
      accountHolder: toText(item.accountHolder, 60),
      depositorName: toText(item.depositorName, 60),
    }));
}

function normalizePayment(item: UnknownRecord, index: number): PaymentItem {
  return {
    id: toId(item.id, `payment-${index + 1}`),
    label: toText(item.label),
    bank: toText(item.bank, 60),
    accountNumber: toText(item.accountNumber, 40),
    amount: normalizeAmount(item.amount),
    payer: item.payer === 'self' ? 'self' : 'loan',
    confirmed: item.confirmed === true,
    memo: toText(item.memo),
  };
}

function normalizeEvent(
  item: UnknownRecord,
  index: number
): ScheduleEvent | null {
  const startDate = toDate(item.startDate);

  if (!startDate) {
    return null;
  }

  const rawEnd = toDate(item.endDate);
  const endDate = rawEnd && rawEnd >= startDate ? rawEnd : startDate;
  const category = isScheduleCategoryId(item.category)
    ? item.category
    : 'moving';
  const allDay = item.allDay !== false;

  return {
    id: toId(item.id, `event-${index + 1}`),
    title: toText(item.title) || '일정',
    category,
    startDate,
    endDate,
    allDay,
    startTime: allDay ? '' : toTime(item.startTime),
    vendor: toText(item.vendor),
    memo: toText(item.memo),
    done: item.done === true,
  };
}

function normalizeCost(item: UnknownRecord, index: number): CostItem {
  return {
    id: toId(item.id, `cost-${index + 1}`),
    label: toText(item.label),
    estimated: normalizeAmount(item.estimated),
    actual: normalizeAmount(item.actual),
    done: item.done === true,
    memo: toText(item.memo),
  };
}

function normalizeCustomChecklistItem(
  item: UnknownRecord,
  index: number
): ChecklistCustomItem | null {
  if (!isChecklistStageId(item.stageId)) {
    return null;
  }

  const label = toText(item.label);

  if (!label) {
    return null;
  }

  return {
    id: toId(item.id, `todo-${index + 1}`),
    stageId: item.stageId,
    label,
  };
}

function normalizeV1(raw: UnknownRecord): PlannerState {
  const basics = isRecord(raw.basics) ? raw.basics : {};
  const balance = isRecord(raw.balance) ? raw.balance : {};
  const groups = isRecord(balance.groups) ? balance.groups : null;
  const purchaseType: PurchaseType =
    balance.purchaseType === 'resale' ? 'resale' : 'presale';
  const checklist = isRecord(raw.checklist) ? raw.checklist : {};
  const meta = isRecord(raw.meta) ? raw.meta : {};

  const normalizedGroups = groups
    ? {
        total: normalizeBalanceItems(groups.total, 'total'),
        paid: normalizeBalanceItems(groups.paid, 'paid'),
        upcoming: normalizeBalanceItems(groups.upcoming, 'upcoming'),
        loan: normalizeBalanceItems(groups.loan, 'loan'),
      }
    : createBalanceTemplate(purchaseType);

  return {
    version: PLANNER_SCHEMA_VERSION,
    basics: {
      unitLabel: toText(basics.unitLabel, 60),
      moveInDate: toDate(basics.moveInDate),
      balanceDate: toDate(basics.balanceDate),
    },
    balance: { purchaseType, groups: normalizedGroups },
    payments: toArray(raw.payments).filter(isRecord).map(normalizePayment),
    events: toArray(raw.events)
      .filter(isRecord)
      .map(normalizeEvent)
      .filter((event): event is ScheduleEvent => event !== null),
    costs: toArray(raw.costs).filter(isRecord).map(normalizeCost),
    checklist: {
      memo: toText(checklist.memo, CHECKLIST_MEMO_MAX_LENGTH),
      completedIds: toUniqueIds(checklist.completedIds),
      customItems: toArray(checklist.customItems)
        .filter(isRecord)
        .map(normalizeCustomChecklistItem)
        .filter((item): item is ChecklistCustomItem => item !== null),
      // 이 필드가 생기기 전에 저장한 데이터에는 값이 없다.
      hiddenIds: toUniqueIds(checklist.hiddenIds),
    },
    meta: {
      legacyImportedAt: toText(meta.legacyImportedAt, 40),
    },
  };
}

/**
 * 이전 버전 → 다음 버전 변환 목록. 저장 형식을 바꾸면 PLANNER_SCHEMA_VERSION을
 * 올리고 `[이전 버전]: raw => 다음 버전 raw`를 추가한다.
 */
const MIGRATIONS: Record<number, (raw: UnknownRecord) => UnknownRecord> = {};

export type PlannerParseResult =
  | { ok: true; state: PlannerState }
  | { ok: false; reason: 'invalid' | 'unsupported-version' };

/** 저장소나 백업 파일에서 읽은 값을 현재 형식으로 바꾼다. */
export function parsePlannerState(value: unknown): PlannerParseResult {
  if (!isRecord(value)) {
    return { ok: false, reason: 'invalid' };
  }

  const source =
    isRecord(value.state) && value.format === PLANNER_EXPORT_FORMAT
      ? value.state
      : value;

  if (!isRecord(source) || typeof source.version !== 'number') {
    return { ok: false, reason: 'invalid' };
  }

  let version = source.version;
  let current: UnknownRecord = source;

  if (!Number.isInteger(version) || version < 1) {
    return { ok: false, reason: 'invalid' };
  }

  if (version > PLANNER_SCHEMA_VERSION) {
    return { ok: false, reason: 'unsupported-version' };
  }

  while (version < PLANNER_SCHEMA_VERSION) {
    const migrate = MIGRATIONS[version];

    if (!migrate) {
      return { ok: false, reason: 'unsupported-version' };
    }

    current = migrate(current);
    version += 1;
  }

  return { ok: true, state: normalizeV1(current) };
}

export function parsePlannerJson(text: string): PlannerParseResult {
  try {
    return parsePlannerState(JSON.parse(text));
  } catch {
    return { ok: false, reason: 'invalid' };
  }
}

export interface PlannerExportFile {
  format: typeof PLANNER_EXPORT_FORMAT;
  exportedAt: string;
  state: PlannerState;
}

export function createPlannerExport(
  state: PlannerState,
  exportedAt: string
): PlannerExportFile {
  return { format: PLANNER_EXPORT_FORMAT, exportedAt, state };
}
