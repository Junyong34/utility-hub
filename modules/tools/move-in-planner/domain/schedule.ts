import {
  addDays,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns';

import { isDateKey, toDateKey, type DateKey } from './dates.ts';
import type {
  PlannerState,
  ScheduleCategoryId,
  ScheduleEvent,
} from './planner-types.ts';

export interface ScheduleCategoryDefinition {
  id: ScheduleCategoryId;
  label: string;
}

/** 일정 분류 6개. 색 토큰은 `--schedule-<id>` (app/globals.css) */
export const SCHEDULE_CATEGORIES: readonly ScheduleCategoryDefinition[] = [
  { id: 'finance', label: '잔금·대출' },
  { id: 'construction', label: '시공' },
  { id: 'grout', label: '줄눈·탄성' },
  { id: 'cleaning', label: '청소' },
  { id: 'delivery', label: '배송' },
  { id: 'moving', label: '이사·기타' },
];

export const SCHEDULE_CATEGORY_IDS: readonly ScheduleCategoryId[] =
  SCHEDULE_CATEGORIES.map(category => category.id);

export function isScheduleCategoryId(
  value: unknown
): value is ScheduleCategoryId {
  return (
    typeof value === 'string' &&
    (SCHEDULE_CATEGORY_IDS as readonly string[]).includes(value)
  );
}

export function getScheduleCategoryLabel(id: ScheduleCategoryId): string {
  return SCHEDULE_CATEGORIES.find(category => category.id === id)?.label ?? '';
}

export interface ScheduleQuickPick {
  label: string;
  title: string;
  category: ScheduleCategoryId;
}

/** 일정 등록 빠른 선택: 줄눈·붙박이장·냉장고장·조명·실링팬·입주청소·가구·가전 배송·기타를 6개 분류에 나눠 담는다. */
export const SCHEDULE_QUICK_PICKS: readonly ScheduleQuickPick[] = [
  { label: '줄눈', title: '줄눈 시공', category: 'grout' },
  { label: '탄성코트', title: '탄성코트 시공', category: 'grout' },
  { label: '붙박이장', title: '붙박이장 시공', category: 'construction' },
  { label: '냉장고장', title: '냉장고장 시공', category: 'construction' },
  { label: '조명', title: '조명 시공', category: 'construction' },
  { label: '실링팬', title: '실링팬 설치', category: 'construction' },
  { label: '입주청소', title: '입주청소', category: 'cleaning' },
  { label: '가구 배송', title: '가구 배송', category: 'delivery' },
  { label: '가전 배송', title: '가전 배송', category: 'delivery' },
  { label: '사전점검', title: '사전점검', category: 'moving' },
];

export type TimelineSource = 'user' | 'balance-date' | 'move-in-date';

export interface TimelineEntry extends ScheduleEvent {
  /** 사용자 일정인지, 기본 일정(잔금일·이사일)에서 자동으로 만든 것인지 */
  source: TimelineSource;
}

const MAX_EVENT_DAYS = 62;

/** 일정이 걸친 날짜 목록 (최대 62일) */
export function getEventDays(
  event: Pick<ScheduleEvent, 'startDate' | 'endDate'>
): DateKey[] {
  if (!isDateKey(event.startDate)) {
    return [];
  }

  const start = parseISO(event.startDate);
  const end =
    isDateKey(event.endDate) && event.endDate >= event.startDate
      ? parseISO(event.endDate)
      : start;
  const capped = eachDayOfInterval({ start, end }).slice(0, MAX_EVENT_DAYS);

  return capped.map(toDateKey);
}

function compareEntries(left: ScheduleEvent, right: ScheduleEvent): number {
  if (left.startDate !== right.startDate) {
    return left.startDate < right.startDate ? -1 : 1;
  }

  const leftTime = left.allDay ? '' : left.startTime;
  const rightTime = right.allDay ? '' : right.startTime;

  if (leftTime !== rightTime) {
    return leftTime < rightTime ? -1 : 1;
  }

  return left.title.localeCompare(right.title, 'ko');
}

/** 사용자 일정 + 잔금일·이사일 자동 일정을 날짜순으로 합친다. */
export function buildTimeline(
  state: Pick<PlannerState, 'basics' | 'events'>
): TimelineEntry[] {
  const entries: TimelineEntry[] = state.events.map(event => ({
    ...event,
    source: 'user',
  }));
  const { balanceDate, moveInDate } = state.basics;

  if (isDateKey(balanceDate)) {
    entries.push({
      id: 'auto-balance-date',
      title: '잔금일 · 대출 실행',
      category: 'finance',
      startDate: balanceDate,
      endDate: balanceDate,
      allDay: true,
      startTime: '',
      vendor: '',
      memo: '',
      done: false,
      source: 'balance-date',
    });
  }

  if (isDateKey(moveInDate)) {
    entries.push({
      id: 'auto-move-in-date',
      title: '이사',
      category: 'moving',
      startDate: moveInDate,
      endDate: moveInDate,
      allDay: true,
      startTime: '',
      vendor: '',
      memo: '',
      done: false,
      source: 'move-in-date',
    });
  }

  return entries.sort(compareEntries);
}

/** 날짜별로 일정을 묶는다 (여러 날 일정은 걸친 날마다 들어간다). */
export function groupEntriesByDate<T extends ScheduleEvent>(
  entries: readonly T[]
): Map<DateKey, T[]> {
  const byDate = new Map<DateKey, T[]>();

  for (const entry of entries) {
    for (const day of getEventDays(entry)) {
      const list = byDate.get(day) ?? [];
      list.push(entry);
      byDate.set(day, list);
    }
  }

  return byDate;
}

/** 새로 등록·수정하는 일정과 같은 날에 걸친 기존 사용자 일정 */
export function findOverlappingEvents(
  candidate: Pick<ScheduleEvent, 'startDate' | 'endDate'> & { id?: string },
  events: readonly ScheduleEvent[]
): ScheduleEvent[] {
  const candidateDays = new Set(getEventDays(candidate));

  if (candidateDays.size === 0) {
    return [];
  }

  return events.filter(
    event =>
      event.id !== candidate.id &&
      getEventDays(event).some(day => candidateDays.has(day))
  );
}

export interface OverlapDay {
  date: DateKey;
  events: ScheduleEvent[];
}

/** 사용자 일정 두 건 이상이 겹치는 날 목록 (날짜순) */
export function findOverlapDays(
  events: readonly ScheduleEvent[]
): OverlapDay[] {
  return [...groupEntriesByDate(events).entries()]
    .filter(([, list]) => list.length >= 2)
    .sort(([left], [right]) => (left < right ? -1 : 1))
    .map(([date, list]) => ({ date, events: list }));
}

export interface DayCellSummary<T> {
  visible: T[];
  hiddenCount: number;
}

/** 달력 칸: 3건 이상이면 앞의 2건만 보여주고 나머지는 `+n`으로 줄인다. */
export function summarizeDayCell<T>(entries: readonly T[]): DayCellSummary<T> {
  if (entries.length < 3) {
    return { visible: [...entries], hiddenCount: 0 };
  }

  return { visible: entries.slice(0, 2), hiddenCount: entries.length - 2 };
}

export interface CalendarDay {
  date: DateKey;
  dayOfMonth: number;
  inMonth: boolean;
}

/** `yyyy-MM` 월의 달력 칸 (일요일 시작, 주 단위로 6주 이하) */
export function buildMonthGrid(month: string): CalendarDay[][] {
  const monthStart = parseISO(`${month}-01`);
  const start = startOfWeek(startOfMonth(monthStart), { weekStartsOn: 0 });
  const end = endOfWeek(endOfMonth(monthStart), { weekStartsOn: 0 });
  const days = eachDayOfInterval({ start, end });
  const weeks: CalendarDay[][] = [];

  for (let index = 0; index < days.length; index += 7) {
    weeks.push(
      days.slice(index, index + 7).map(day => ({
        date: toDateKey(day),
        dayOfMonth: day.getDate(),
        inMonth: format(day, 'yyyy-MM') === month,
      }))
    );
  }

  return weeks;
}

/** 기준일이 들어 있는 주(일~토)의 날짜 */
export function buildWeekDays(anchor: DateKey): DateKey[] {
  const start = startOfWeek(parseISO(anchor), { weekStartsOn: 0 });
  return Array.from({ length: 7 }, (_, index) =>
    toDateKey(addDays(start, index))
  );
}

/** 오늘 이후(오늘 포함)에 끝나는 일정 */
export function getUpcomingEntries<T extends ScheduleEvent>(
  entries: readonly T[],
  today: DateKey
): T[] {
  return entries.filter(entry => (entry.endDate || entry.startDate) >= today);
}

/** 오늘 이후 아직 완료하지 않은 첫 일정 */
export function getNextEntry<T extends ScheduleEvent>(
  entries: readonly T[],
  today: DateKey
): T | null {
  return getUpcomingEntries(entries, today).find(entry => !entry.done) ?? null;
}

export type FlowStepStatus = 'done' | 'in-progress' | 'upcoming';

export interface FlowStep {
  category: ScheduleCategoryId;
  label: string;
  doneCount: number;
  totalCount: number;
  status: FlowStepStatus;
}

/**
 * 입주까지 흐름: 일정에 나온 분류를 처음 나온 날짜 순서로 늘어놓고 진행 상태를 붙인다.
 * 모두 완료면 done, 일부 완료이거나 오늘이 기간 안이면 in-progress.
 */
export function buildCategoryFlow(
  entries: readonly ScheduleEvent[],
  today: DateKey
): FlowStep[] {
  const steps = new Map<ScheduleCategoryId, ScheduleEvent[]>();
  const sorted = [...entries].sort(compareEntries);

  for (const entry of sorted) {
    const list = steps.get(entry.category) ?? [];
    list.push(entry);
    steps.set(entry.category, list);
  }

  return [...steps.entries()].map(([category, list]) => {
    const doneCount = list.filter(entry => entry.done).length;
    const ongoing = list.some(
      entry => !entry.done && entry.startDate <= today && today <= entry.endDate
    );
    const status: FlowStepStatus =
      doneCount === list.length
        ? 'done'
        : doneCount > 0 || ongoing
          ? 'in-progress'
          : 'upcoming';

    return {
      category,
      label: getScheduleCategoryLabel(category),
      doneCount,
      totalCount: list.length,
      status,
    };
  });
}
