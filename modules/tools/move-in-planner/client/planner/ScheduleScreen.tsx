'use client';

import { useMemo, useState } from 'react';
import { addMonths, format, parseISO } from 'date-fns';
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PlusIcon,
} from 'lucide-react';

import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import { cn } from '@/shared/ui/class-names';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog';
import { StatTile } from '@/shared/ui/stat-tile';
import { StatusBadge } from '@/shared/ui/status-badge';
import { ToggleGroup, ToggleGroupItem } from '@/shared/ui/toggle-group';
import {
  addDaysToKey,
  buildCategoryFlow,
  buildMonthGrid,
  buildTimeline,
  buildWeekDays,
  calculateDday,
  findOverlapDays,
  formatDateRange,
  formatDday,
  formatShortDate,
  getNextEntry,
  getUpcomingEntries,
  groupEntriesByDate,
  SCHEDULE_CATEGORIES,
  summarizeDayCell,
  type ScheduleCategoryId,
  type ScheduleEvent,
  type TimelineEntry,
} from '../../public';
import { ScheduleCategoryLabel } from '../../ui/planner/ScheduleCategoryLabel';
import { SCHEDULE_COLOR_CLASS } from '../../ui/planner/schedule-colors';
import { EventFormSheet, type EventFormResult } from './EventFormSheet';
import { createItemId } from './ids';
import { patchById, removeById } from './list-actions';
import { PlannerScreenIntro } from './PlannerScreenIntro';
import { usePlanner } from './PlannerProvider';

type ScheduleView = 'month' | 'week' | 'list';
const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'];

function formatEntryDday(
  startDate: string,
  endDate: string,
  today: string
): { label: string; urgent: boolean } | null {
  const startDays = calculateDday(startDate, today);
  if (startDays === null) return null;

  if (startDays > 0) {
    return { label: `D-${startDays}`, urgent: startDays <= 3 };
  }

  const endDays = calculateDday(endDate || startDate, today);
  if (startDays === 0 || (endDays !== null && endDays >= 0)) {
    return { label: startDays === 0 ? '오늘' : '진행 중', urgent: true };
  }

  return null;
}

function EntryCard({
  entry,
  today,
  compact = false,
  onOpen,
  onToggleDone,
}: {
  entry: TimelineEntry;
  today: string;
  compact?: boolean;
  onOpen: (entry: TimelineEntry) => void;
  onToggleDone: (entry: TimelineEntry) => void;
}) {
  const isUser = entry.source === 'user';
  const dday = entry.done
    ? null
    : formatEntryDday(entry.startDate, entry.endDate, today);

  return (
    <li
      data-testid="schedule-entry"
      className={cn(
        'group flex h-full flex-col justify-between rounded-xl border border-hairline-soft bg-card transition-colors',
        compact ? 'p-3' : 'p-4',
        isUser && 'hover:border-hairline-strong hover:bg-surface/40',
        entry.done && 'bg-surface/50'
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 text-xs tabular-nums">
          <span className="font-medium text-foreground/80">
            {formatDateRange(entry.startDate, entry.endDate)}
          </span>
          {!entry.allDay && entry.startTime ? (
            <span className="text-muted-foreground">· {entry.startTime}</span>
          ) : null}
          {dday ? (
            <span
              className={cn(
                'ml-0.5 text-[0.7rem] font-semibold',
                dday.urgent ? 'text-primary-text' : 'text-muted-foreground'
              )}
            >
              {dday.label}
            </span>
          ) : null}
        </div>
        {isUser ? (
          <Checkbox
            checked={entry.done}
            onCheckedChange={() => onToggleDone(entry)}
            aria-label={`${entry.title} 완료`}
          />
        ) : (
          <span className="shrink-0 text-[0.7rem] text-muted-foreground">
            기본 일정
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={() => onOpen(entry)}
        disabled={!isUser}
        className={cn(
          'flex min-w-0 flex-1 flex-col items-start rounded-sm text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:cursor-default',
          compact ? 'mt-1.5' : 'mt-2.5'
        )}
      >
        <span
          className={cn(
            'line-clamp-2 text-[0.95rem] leading-snug font-semibold tracking-[-0.01em] text-foreground',
            entry.done && 'text-muted-foreground line-through'
          )}
        >
          {entry.title}
        </span>
        {entry.memo ? (
          <span className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {entry.memo}
          </span>
        ) : null}
      </button>

      <div
        className={cn(
          'flex items-center justify-between gap-2 border-t border-hairline-soft/80 text-xs text-muted-foreground',
          compact ? 'mt-2.5 pt-2' : 'mt-3.5 pt-2.5'
        )}
      >
        <ScheduleCategoryLabel category={entry.category} />
        {entry.vendor ? (
          <span className="truncate text-right">{entry.vendor}</span>
        ) : !isUser ? (
          <span className="truncate text-right">현황에서 날짜 변경</span>
        ) : null}
      </div>
    </li>
  );
}

function MonthView({
  month,
  onMonthChange,
  byDate,
  today,
  selectedDate,
  onSelectDate,
  onOpenDay,
  onOpenEntry,
  onAdd,
}: {
  month: string;
  onMonthChange: (month: string) => void;
  byDate: Map<string, TimelineEntry[]>;
  today: string;
  selectedDate: string | null;
  onSelectDate: (date: string) => void;
  onOpenDay: (date: string) => void;
  onOpenEntry: (entry: TimelineEntry) => void;
  onAdd: (date: string) => void;
}) {
  const weeks = useMemo(() => buildMonthGrid(month), [month]);
  const shift = (offset: number) =>
    onMonthChange(
      format(addMonths(parseISO(`${month}-01`), offset), 'yyyy-MM')
    );
  const title = format(parseISO(`${month}-01`), 'yyyy년 M월');
  const todayMonth = today.slice(0, 7);
  const selectedEntries = selectedDate ? (byDate.get(selectedDate) ?? []) : [];

  return (
    <div className="rounded-xl border border-hairline-soft bg-card p-2.5 sm:p-3.5">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => shift(-1)}
          aria-label="이전 달"
        >
          <ChevronLeftIcon aria-hidden="true" />
        </Button>
        <div className="flex items-center gap-2">
          <h2 className="font-semibold" aria-live="polite">
            {title}
          </h2>
          {month !== todayMonth ? (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => onMonthChange(todayMonth)}
            >
              오늘
            </Button>
          ) : null}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => shift(1)}
          aria-label="다음 달"
        >
          <ChevronRightIcon aria-hidden="true" />
        </Button>
      </div>
      <div
        role="grid"
        aria-label={`${title} 일정 달력`}
        className="grid grid-cols-7 gap-px overflow-hidden rounded-lg bg-hairline-soft"
      >
        <div role="row" className="contents">
          {WEEKDAY_LABELS.map(label => (
            <div
              role="columnheader"
              key={label}
              className="bg-surface py-1.5 text-center text-xs font-medium text-muted-foreground"
            >
              {label}
            </div>
          ))}
        </div>
        {weeks.map(week => (
          <div role="row" key={week[0].date} className="contents">
            {week.map(day => {
              const entries = byDate.get(day.date) ?? [];
              const { visible, hiddenCount } = summarizeDayCell(entries);
              const isSelected = selectedDate === day.date;
              const isToday = day.date === today;
              const dateButtonLabel = `${formatShortDate(day.date)} 일정 ${entries.length}건`;

              const handleCellClick = () => {
                onSelectDate(day.date);
                if (entries.length === 0) {
                  onAdd(day.date);
                } else {
                  onOpenDay(day.date);
                }
              };

              return (
                <div
                  role="gridcell"
                  key={day.date}
                  data-date={day.date}
                  data-selected={isSelected || undefined}
                  onClick={handleCellClick}
                  className={cn(
                    'group relative flex min-h-20 cursor-pointer flex-col bg-card p-1 transition-colors hover:bg-cream-soft/70 sm:min-h-24 sm:p-1.5',
                    !day.inMonth && 'bg-surface/60 text-muted-foreground',
                    isSelected &&
                      'bg-cream-soft/80 ring-1 ring-inset ring-primary/50'
                  )}
                >
                  <div className="mb-1 flex items-center justify-between gap-0.5">
                    <button
                      type="button"
                      onClick={event => {
                        event.stopPropagation();
                        handleCellClick();
                      }}
                      aria-label={dateButtonLabel}
                      className={cn(
                        'flex size-6 items-center justify-center rounded-full text-xs tabular-nums transition-colors hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60',
                        isToday &&
                          'bg-primary-action font-semibold text-on-primary-action hover:bg-primary-action-active'
                      )}
                    >
                      {day.dayOfMonth}
                    </button>
                    <button
                      type="button"
                      onClick={event => {
                        event.stopPropagation();
                        onSelectDate(day.date);
                        onAdd(day.date);
                      }}
                      aria-label={`${formatShortDate(day.date)} 일정 등록`}
                      className={cn(
                        'hidden size-5 items-center justify-center rounded text-muted-foreground transition-opacity hover:bg-cream hover:text-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 sm:inline-flex',
                        isSelected
                          ? 'opacity-100'
                          : 'opacity-0 group-hover:opacity-100'
                      )}
                    >
                      <PlusIcon className="size-3" aria-hidden="true" />
                    </button>
                  </div>
                  <ul className="flex flex-col gap-0.5">
                    {visible.map(entry => (
                      <li key={entry.id} className="min-w-0">
                        <button
                          type="button"
                          onClick={event => {
                            event.stopPropagation();
                            onSelectDate(day.date);
                            if (entry.source === 'user') {
                              onOpenEntry(entry);
                            } else {
                              onOpenDay(day.date);
                            }
                          }}
                          className={cn(
                            'block w-full truncate rounded-[3px] border-l-2 px-1 text-left text-[0.68rem] leading-4 transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/60',
                            SCHEDULE_COLOR_CLASS[entry.category].bar,
                            SCHEDULE_COLOR_CLASS[entry.category].soft,
                            entry.done && 'line-through opacity-70'
                          )}
                        >
                          {entry.title}
                        </button>
                      </li>
                    ))}
                  </ul>
                  {hiddenCount > 0 ? (
                    <button
                      type="button"
                      onClick={event => {
                        event.stopPropagation();
                        onSelectDate(day.date);
                        onOpenDay(day.date);
                      }}
                      className="mt-0.5 self-start rounded-sm px-1 text-[0.68rem] font-semibold text-primary-text hover:underline"
                      aria-label={`${formatShortDate(day.date)} 일정 ${hiddenCount}건 더 보기`}
                    >
                      +{hiddenCount}
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-0.5 text-xs text-muted-foreground">
        {selectedDate ? (
          <>
            <span className="tabular-nums">
              <strong className="font-semibold text-foreground">
                {formatShortDate(selectedDate)}
              </strong>{' '}
              ·{' '}
              {selectedEntries.length > 0
                ? `일정 ${selectedEntries.length}건`
                : '등록된 일정 없음'}
            </span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => onAdd(selectedDate)}
            >
              <PlusIcon aria-hidden="true" />
              {formatShortDate(selectedDate, false)} 일정 등록
            </Button>
          </>
        ) : (
          <span>날짜 칸을 누르면 바로 일정을 등록할 수 있어요.</span>
        )}
      </div>
    </div>
  );
}

function WeekView({
  anchor,
  onAnchorChange,
  byDate,
  today,
  onOpen,
  onToggleDone,
  onAdd,
}: {
  anchor: string;
  onAnchorChange: (anchor: string) => void;
  byDate: Map<string, TimelineEntry[]>;
  today: string;
  onOpen: (entry: TimelineEntry) => void;
  onToggleDone: (entry: TimelineEntry) => void;
  onAdd: (date: string) => void;
}) {
  const days = useMemo(() => buildWeekDays(anchor), [anchor]);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => onAnchorChange(addDaysToKey(anchor, -7))}
          aria-label="이전 주"
        >
          <ChevronLeftIcon aria-hidden="true" />
        </Button>
        <h2 className="font-semibold tabular-nums">
          {formatShortDate(days[0], false)} – {formatShortDate(days[6], false)}
        </h2>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => onAnchorChange(addDaysToKey(anchor, 7))}
          aria-label="다음 주"
        >
          <ChevronRightIcon aria-hidden="true" />
        </Button>
      </div>
      <ol className="flex flex-col gap-2">
        {days.map(day => {
          const entries = byDate.get(day) ?? [];
          return (
            <li
              key={day}
              className="rounded-lg border border-hairline-soft bg-card px-3 py-2"
            >
              <div className="mb-1 flex items-center justify-between">
                <span
                  className={cn(
                    'text-sm font-medium',
                    day === today && 'text-primary-text'
                  )}
                >
                  {formatShortDate(day)}
                  {day === today ? ' · 오늘' : ''}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => onAdd(day)}
                  aria-label={`${formatShortDate(day)} 일정 등록`}
                >
                  <PlusIcon aria-hidden="true" />
                </Button>
              </div>
              {entries.length === 0 ? (
                <p className="text-xs text-muted-foreground">일정 없음</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {entries.map(entry => (
                    <EntryCard
                      key={entry.id}
                      entry={entry}
                      today={today}
                      compact
                      onOpen={onOpen}
                      onToggleDone={onToggleDone}
                    />
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function ScheduleScreen() {
  const { state, today, update } = usePlanner();
  const [view, setView] = useState<ScheduleView>('month');
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [weekAnchor, setWeekAnchor] = useState(today);
  const [hidden, setHidden] = useState<ScheduleCategoryId[]>([]);
  const [showPast, setShowPast] = useState(false);
  const [dayListDate, setDayListDate] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [form, setForm] = useState<{
    open: boolean;
    editing: ScheduleEvent | null;
    date: string;
  }>({
    open: false,
    editing: null,
    date: today,
  });

  const timeline = useMemo(() => buildTimeline(state), [state]);
  const filtered = useMemo(
    () => timeline.filter(entry => !hidden.includes(entry.category)),
    [timeline, hidden]
  );
  const byDate = useMemo(() => groupEntriesByDate(filtered), [filtered]);
  const next = getNextEntry(timeline, today);
  const remaining = getUpcomingEntries(timeline, today).filter(
    entry => !entry.done
  ).length;
  const overlapDays = useMemo(
    () => findOverlapDays(state.events),
    [state.events]
  );
  const flow = useMemo(
    () => buildCategoryFlow(timeline, today),
    [timeline, today]
  );
  const flowDone = flow.filter(step => step.status === 'done').length;
  const listEntries = showPast ? filtered : getUpcomingEntries(filtered, today);

  const openNew = (date: string) =>
    setForm({ open: true, editing: null, date: date || today });
  const openEntry = (entry: TimelineEntry) => {
    if (entry.source !== 'user') return;
    const event: ScheduleEvent = {
      id: entry.id,
      title: entry.title,
      category: entry.category,
      startDate: entry.startDate,
      endDate: entry.endDate,
      allDay: entry.allDay,
      startTime: entry.startTime,
      vendor: entry.vendor,
      memo: entry.memo,
      done: entry.done,
    };
    setDayListDate(null);
    setForm({ open: true, editing: event, date: event.startDate });
  };
  const toggleDone = (entry: TimelineEntry) => {
    if (entry.source !== 'user') return;
    update(current => ({
      ...current,
      events: patchById(current.events, entry.id, { done: !entry.done }),
    }));
  };

  const handleSave = ({ event, addCost }: EventFormResult) => {
    update(current => {
      const events = event.id
        ? patchById(current.events, event.id, event)
        : [...current.events, { ...event, id: createItemId('event') }];
      const costs = addCost
        ? [
            ...current.costs,
            {
              id: createItemId('cost'),
              label: event.title,
              estimated: addCost.amount,
              actual: 0,
              done: false,
              memo: event.vendor,
            },
          ]
        : current.costs;
      return { ...current, events, costs };
    });
    setForm(current => ({ ...current, open: false }));
  };

  const handleDelete = (id: string) => {
    update(current => ({ ...current, events: removeById(current.events, id) }));
    setForm(current => ({ ...current, open: false }));
  };

  const dayEntries = dayListDate ? (byDate.get(dayListDate) ?? []) : [];

  return (
    <div className="flex flex-col gap-5">
      <PlannerScreenIntro
        description="시공·청소·배송 일정을 모아 보고 겹치는 날을 확인해요."
        actions={
          <Button type="button" onClick={() => openNew(selectedDate ?? today)}>
            <PlusIcon aria-hidden="true" />
            일정 등록
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          className="col-span-2 lg:col-span-1"
          label={
            next
              ? `다음 일정 · ${formatShortDate(next.startDate, false)} (${formatDday(calculateDday(next.startDate, today))})`
              : '다음 일정'
          }
          value={next ? next.title : '없음'}
          emphasis
        />
        <StatTile
          label="잔금일"
          value={formatDday(calculateDday(state.basics.balanceDate, today))}
          hint={
            state.basics.balanceDate
              ? formatShortDate(state.basics.balanceDate)
              : '현황에서 입력'
          }
        />
        <StatTile
          label="이사일"
          value={formatDday(calculateDday(state.basics.moveInDate, today))}
          hint={
            state.basics.moveInDate
              ? formatShortDate(state.basics.moveInDate)
              : '현황에서 입력'
          }
        />
        <StatTile label="남은 일정" value={`${remaining}건`} />
      </div>

      {overlapDays.length > 0 ? (
        <section
          role="status"
          className="flex flex-col gap-1.5 rounded-lg border border-amber-700/30 bg-amber-50 px-4 py-3 text-sm leading-[1.5] text-pretty dark:bg-amber-950/40"
        >
          <StatusBadge tone="warning">
            겹치는 일정 {overlapDays.length}건
          </StatusBadge>
          <ul className="flex flex-col gap-0.5">
            {overlapDays.map(day => (
              <li key={day.date}>
                {formatShortDate(day.date, false)}{' '}
                {day.events.map(event => event.title).join('·')} 일정이 같은
                날입니다. 업체와 작업 순서를 확인하세요.
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {flow.length > 0 ? (
        <section
          aria-labelledby="schedule-flow"
          className="rounded-lg border border-hairline-soft bg-card px-4 py-3"
        >
          <div className="flex items-center justify-between">
            <h2 id="schedule-flow" className="text-sm font-semibold">
              입주까지 흐름
            </h2>
            <span className="text-xs text-muted-foreground">
              {flowDone} / {flow.length} 완료
            </span>
          </div>
          <ol className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
            {flow.map((step, index) => (
              <li key={step.category} className="flex items-center gap-1.5">
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full border px-2 py-0.5',
                    step.status === 'done' &&
                      'border-hairline bg-surface text-muted-foreground',
                    step.status === 'in-progress' &&
                      'border-primary/40 bg-cream-soft font-semibold',
                    step.status === 'upcoming' && 'border-hairline'
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'size-1.5 rounded-full',
                      SCHEDULE_COLOR_CLASS[step.category].dot
                    )}
                  />
                  {step.label}
                  {step.status === 'done' ? (
                    <CheckIcon aria-label="완료" className="size-3" />
                  ) : null}
                  {step.status === 'in-progress' ? (
                    <span className="font-normal">진행 중</span>
                  ) : null}
                </span>
                {index < flow.length - 1 ? (
                  <span aria-hidden="true" className="text-muted-foreground">
                    ›
                  </span>
                ) : null}
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <div className="flex flex-col gap-3">
        <ToggleGroup
          type="single"
          value={view}
          onValueChange={value => value && setView(value as ScheduleView)}
          aria-label="보기 방식"
          className="justify-start"
        >
          <ToggleGroupItem variant="outline" value="month">
            월간
          </ToggleGroupItem>
          <ToggleGroupItem variant="outline" value="week">
            주간
          </ToggleGroupItem>
          <ToggleGroupItem variant="outline" value="list">
            목록
          </ToggleGroupItem>
        </ToggleGroup>
        <div
          role="group"
          aria-label="분류 필터"
          className="flex flex-wrap gap-1.5"
        >
          {SCHEDULE_CATEGORIES.map(category => {
            const active = !hidden.includes(category.id);
            return (
              <button
                key={category.id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  setHidden(current =>
                    current.includes(category.id)
                      ? current.filter(id => id !== category.id)
                      : [...current, category.id]
                  )
                }
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60',
                  active
                    ? 'border-hairline-strong bg-card'
                    : 'border-hairline bg-surface text-muted-foreground line-through'
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'size-2 rounded-full',
                    SCHEDULE_COLOR_CLASS[category.id].dot,
                    !active && 'opacity-40'
                  )}
                />
                {category.label}
              </button>
            );
          })}
        </div>
      </div>

      {view === 'month' ? (
        <MonthView
          month={month}
          onMonthChange={setMonth}
          byDate={byDate}
          today={today}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          onOpenDay={setDayListDate}
          onOpenEntry={openEntry}
          onAdd={openNew}
        />
      ) : null}
      {view === 'week' ? (
        <WeekView
          anchor={weekAnchor}
          onAnchorChange={setWeekAnchor}
          byDate={byDate}
          today={today}
          onOpen={openEntry}
          onToggleDone={toggleDone}
          onAdd={openNew}
        />
      ) : null}

      {view === 'list' || view === 'month' ? (
        <section
          aria-labelledby="schedule-list-title"
          className="flex flex-col gap-2"
        >
          <div className="flex items-center justify-between">
            <h2 id="schedule-list-title" className="font-semibold">
              {showPast ? '전체 일정' : '다가오는 일정'}
            </h2>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => setShowPast(value => !value)}
            >
              {showPast ? '다가오는 일정만' : '지난 일정 포함'}
            </Button>
          </div>
          {listEntries.length === 0 ? (
            <p className="rounded-lg border border-dashed border-hairline-strong px-4 py-6 text-center text-sm text-muted-foreground">
              등록한 일정이 없어요. 줄눈·입주청소·가전 배송 일정을 추가해
              보세요.
            </p>
          ) : (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {listEntries.map(entry => (
                <EntryCard
                  key={entry.id}
                  entry={entry}
                  today={today}
                  onOpen={openEntry}
                  onToggleDone={toggleDone}
                />
              ))}
            </ul>
          )}
        </section>
      ) : null}

      <Dialog
        open={dayListDate !== null}
        onOpenChange={open => !open && setDayListDate(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {dayListDate ? formatShortDate(dayListDate) : ''} 일정
            </DialogTitle>
            <DialogDescription>{dayEntries.length}건</DialogDescription>
          </DialogHeader>
          {dayEntries.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              이 날은 일정이 없어요.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {dayEntries.map(entry => (
                <EntryCard
                  key={entry.id}
                  entry={entry}
                  today={today}
                  compact
                  onOpen={openEntry}
                  onToggleDone={toggleDone}
                />
              ))}
            </ul>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              const date = dayListDate ?? today;
              setDayListDate(null);
              openNew(date);
            }}
          >
            <PlusIcon aria-hidden="true" />이 날 일정 등록
          </Button>
        </DialogContent>
      </Dialog>

      <EventFormSheet
        open={form.open}
        onOpenChange={open => setForm(current => ({ ...current, open }))}
        editing={form.editing}
        defaultDate={form.date}
        events={state.events}
        onSave={handleSave}
        onDelete={handleDelete}
      />

      <div className="fixed right-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 md:hidden print:hidden">
        <Button
          type="button"
          size="icon-lg"
          className="rounded-full shadow-mockup"
          onClick={() => openNew(selectedDate ?? today)}
          aria-label="일정 등록"
        >
          <PlusIcon aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
