import { calculateBalanceSummary, summarizePayments } from './balance.ts';
import { calculateChecklistProgress, pickNextTodos } from './checklist.ts';
import { summarizeCosts } from './costs.ts';
import { calculateDday, type DateKey } from './dates.ts';
import {
  buildTimeline,
  findOverlapDays,
  getNextEntry,
  getUpcomingEntries,
} from './schedule.ts';
import type { PlannerState } from './planner-types.ts';

/** 현황판 숫자 묶음 */
export function buildDashboardSummary(state: PlannerState, today: DateKey) {
  const balance = calculateBalanceSummary(state.balance.groups);
  const costs = summarizeCosts(state.costs);
  const payments = summarizePayments(state.payments);
  const checklist = calculateChecklistProgress(state.checklist);
  const timeline = buildTimeline(state);
  const userEvents = timeline.filter(entry => entry.source === 'user');
  const balanceCash = Math.max(balance.cashNeeded, 0);

  return {
    /** 앞으로 필요한 현금 = 잔금 필요 현금 + 아직 내지 않은 부대비용 */
    totalCashNeeded: balanceCash + costs.unpaidAmount,
    balanceCashNeeded: balanceCash,
    balance,
    costs,
    payments,
    checklist,
    nextTodos: pickNextTodos(checklist, 3),
    balanceDday: calculateDday(state.basics.balanceDate, today),
    moveInDday: calculateDday(state.basics.moveInDate, today),
    nextEntry: getNextEntry(timeline, today),
    nextUserEvent: getNextEntry(userEvents, today),
    userEventCount: userEvents.length,
    remainingEventCount: getUpcomingEntries(timeline, today).filter(
      entry => !entry.done
    ).length,
    overlapDays: findOverlapDays(state.events),
  };
}

export type DashboardSummary = ReturnType<typeof buildDashboardSummary>;
