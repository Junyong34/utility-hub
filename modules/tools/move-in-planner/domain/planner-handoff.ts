import { isDateKey } from './dates.ts';
import { normalizeAmount } from './planner-state.ts';
import type { CostItem, PlannerState, ScheduleEvent } from './planner-types.ts';

export interface PlannerHandoffCostInput {
  label: string;
  amount: number;
  memo?: string;
}

export interface PlannerHandoffScheduleInput {
  title: string;
  dueDate: string;
  memo: string;
}

export interface PlannerHandoffInput {
  acquisitionDate?: string;
  registrationDate?: string;
  acquisitionTaxSchedule?: PlannerHandoffScheduleInput;
  schedule?: PlannerHandoffScheduleInput;
  costs: PlannerHandoffCostInput[];
}

export interface ApplyPlannerHandoffResult {
  state: PlannerState;
  addedSchedule: boolean;
  addedCostCount: number;
  updatedCostCount: number;
}

const DEFAULT_SCHEDULE_TITLE = '취득세 신고·납부 기한';
const DEFAULT_SCHEDULE_MEMO = '등기를 미루면 잔금일로부터 60일까지';

function resolveScheduleItem(
  handoff: PlannerHandoffInput
): { title: string; dueDate: string; memo: string } | null {
  if (handoff.schedule) {
    const { title, dueDate, memo } = handoff.schedule;
    return title.trim() && isDateKey(dueDate)
      ? {
          title: title.trim().slice(0, 200),
          dueDate,
          memo: memo.trim().slice(0, 200),
        }
      : null;
  }

  const candidateDate = handoff.acquisitionTaxSchedule?.dueDate
    ? handoff.acquisitionTaxSchedule.dueDate
    : handoff.registrationDate || handoff.acquisitionDate || '';

  if (!isDateKey(candidateDate)) {
    return null;
  }

  return {
    title:
      handoff.acquisitionTaxSchedule?.title.trim().slice(0, 200) ||
      DEFAULT_SCHEDULE_TITLE,
    dueDate: candidateDate,
    memo:
      handoff.acquisitionTaxSchedule?.memo.trim().slice(0, 200) ||
      DEFAULT_SCHEDULE_MEMO,
  };
}

/**
 * 계산기에서 넘어온 일정과 부대비용을 플래너 상태에 병합한다.
 * 동일한 일정이나 같은 이름의 부대비용을 중복 추가하지 않는다.
 */
export function applyPlannerHandoff(
  state: PlannerState,
  handoff: PlannerHandoffInput,
  createId: (prefix: string) => string
): ApplyPlannerHandoffResult {
  const nextBasics =
    !state.basics.balanceDate && isDateKey(handoff.acquisitionDate)
      ? { ...state.basics, balanceDate: handoff.acquisitionDate }
      : state.basics;

  const scheduleItem = resolveScheduleItem(handoff);
  let nextEvents: ScheduleEvent[] = state.events;
  let addedSchedule = false;

  if (scheduleItem) {
    const exists = state.events.some(
      event =>
        event.title === scheduleItem.title &&
        event.startDate === scheduleItem.dueDate &&
        event.memo === scheduleItem.memo
    );

    if (!exists) {
      addedSchedule = true;
      nextEvents = [
        ...state.events,
        {
          id: createId('event'),
          title: scheduleItem.title,
          category: 'finance',
          startDate: scheduleItem.dueDate,
          endDate: scheduleItem.dueDate,
          allDay: true,
          startTime: '',
          vendor: '',
          memo: scheduleItem.memo,
          done: false,
        },
      ];
    }
  }

  const nextCosts: CostItem[] = [...state.costs];
  let addedCostCount = 0;
  let updatedCostCount = 0;

  for (const item of handoff.costs) {
    const label = item.label.trim().slice(0, 200);
    const estimated = normalizeAmount(item.amount);
    const memo = (item.memo ?? '').trim().slice(0, 200);

    if (!label || estimated <= 0) {
      continue;
    }

    const existingIndex = nextCosts.findIndex(
      cost => cost.label.trim() === label
    );

    if (existingIndex >= 0) {
      const existing = nextCosts[existingIndex];
      const nextMemo = memo || existing.memo;

      if (existing.estimated !== estimated || existing.memo !== nextMemo) {
        nextCosts[existingIndex] = {
          ...existing,
          estimated,
          memo: nextMemo,
        };
        updatedCostCount += 1;
      }
      continue;
    }

    nextCosts.push({
      id: createId('cost'),
      label,
      estimated,
      actual: 0,
      done: false,
      memo,
    });
    addedCostCount += 1;
  }

  return {
    state: {
      ...state,
      basics: nextBasics,
      events: nextEvents,
      costs: nextCosts,
    },
    addedSchedule,
    addedCostCount,
    updatedCostCount,
  };
}
