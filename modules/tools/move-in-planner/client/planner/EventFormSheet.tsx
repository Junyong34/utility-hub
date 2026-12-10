'use client';

import { useMemo, useState } from 'react';

import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import { cn } from '@/shared/ui/class-names';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { StatusBadge } from '@/shared/ui/status-badge';
import { Textarea } from '@/shared/ui/textarea';
import {
  findOverlappingEvents,
  formatShortDate,
  SCHEDULE_CATEGORIES,
  SCHEDULE_QUICK_PICKS,
  type ScheduleCategoryId,
  type ScheduleEvent,
} from '../../public';
import { AmountInput } from '../../ui/planner/AmountInput';
import { SCHEDULE_COLOR_CLASS } from '../../ui/planner/schedule-colors';

export interface EventFormResult {
  event: ScheduleEvent;
  /** 부대비용 동시 추가 (예상 금액) */
  addCost: { amount: number } | null;
}

interface EventDraft {
  title: string;
  category: ScheduleCategoryId;
  startDate: string;
  endDate: string;
  allDay: boolean;
  startTime: string;
  vendor: string;
  memo: string;
  addCost: boolean;
  costAmount: number;
}

function toDraft(event: ScheduleEvent | null, defaultDate: string): EventDraft {
  return {
    title: event?.title ?? '',
    category: event?.category ?? 'construction',
    startDate: event?.startDate ?? defaultDate,
    endDate: event?.endDate ?? defaultDate,
    allDay: event?.allDay ?? true,
    startTime: event?.startTime ?? '',
    vendor: event?.vendor ?? '',
    memo: event?.memo ?? '',
    addCost: false,
    costAmount: 0,
  };
}

/** 일정 등록·수정 시트 (모바일은 아래에서 올라오는 시트, PC는 가운데 대화상자) */
export function EventFormSheet({
  open,
  onOpenChange,
  editing,
  defaultDate,
  events,
  onSave,
  onDelete,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: ScheduleEvent | null;
  defaultDate: string;
  events: ScheduleEvent[];
  onSave: (result: EventFormResult) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-auto bottom-0 left-0 max-h-[92dvh] w-full max-w-none translate-x-0 translate-y-0 overflow-y-auto rounded-b-none pb-[calc(1rem+env(safe-area-inset-bottom))] data-open:slide-in-from-bottom-10 data-open:zoom-in-100 sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:pb-6">
        {open ? (
          <EventForm
            key={editing?.id ?? `new-${defaultDate}`}
            editing={editing}
            defaultDate={defaultDate}
            events={events}
            onCancel={() => onOpenChange(false)}
            onSave={onSave}
            onDelete={onDelete}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function EventForm({
  editing,
  defaultDate,
  events,
  onCancel,
  onSave,
  onDelete,
}: {
  editing: ScheduleEvent | null;
  defaultDate: string;
  events: ScheduleEvent[];
  onCancel: () => void;
  onSave: (result: EventFormResult) => void;
  onDelete: (id: string) => void;
}) {
  const [draft, setDraft] = useState(() => toDraft(editing, defaultDate));
  const [submitted, setSubmitted] = useState(false);
  const set = <K extends keyof EventDraft>(key: K, value: EventDraft[K]) =>
    setDraft(current => ({ ...current, [key]: value }));

  const endBeforeStart = Boolean(
    draft.startDate && draft.endDate && draft.endDate < draft.startDate
  );
  const missingTitle = draft.title.trim().length === 0;
  const missingDate = !draft.startDate;
  const overlaps = useMemo(
    () =>
      draft.startDate && !endBeforeStart
        ? findOverlappingEvents(
            {
              id: editing?.id,
              startDate: draft.startDate,
              endDate: draft.endDate || draft.startDate,
            },
            events
          )
        : [],
    [draft.startDate, draft.endDate, endBeforeStart, editing?.id, events]
  );

  const handleSubmit = (formEvent: React.FormEvent) => {
    formEvent.preventDefault();
    setSubmitted(true);

    if (missingTitle || missingDate || endBeforeStart) {
      return;
    }

    onSave({
      event: {
        id: editing?.id ?? '',
        title: draft.title.trim(),
        category: draft.category,
        startDate: draft.startDate,
        endDate: draft.endDate || draft.startDate,
        allDay: draft.allDay,
        startTime: draft.allDay ? '' : draft.startTime,
        vendor: draft.vendor.trim(),
        memo: draft.memo.trim(),
        done: editing?.done ?? false,
      },
      addCost: draft.addCost ? { amount: draft.costAmount } : null,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <DialogHeader>
        <DialogTitle>{editing ? '일정 수정' : '일정 등록'}</DialogTitle>
        <DialogDescription>
          시공·청소·배송 일정을 넣으면 캘린더와 현황판에 바로 반영돼요.
        </DialogDescription>
      </DialogHeader>

      {!editing ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">빠른 선택</p>
          <div className="flex flex-wrap gap-1.5">
            {SCHEDULE_QUICK_PICKS.map(pick => (
              <Button
                key={pick.label}
                type="button"
                size="xs"
                variant={draft.title === pick.title ? 'secondary' : 'outline'}
                onClick={() =>
                  setDraft(current => ({
                    ...current,
                    title: pick.title,
                    category: pick.category,
                  }))
                }
              >
                {pick.label}
              </Button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="event-title">일정 이름</Label>
        <Input
          id="event-title"
          value={draft.title}
          maxLength={80}
          placeholder="예: 줄눈 시공"
          aria-invalid={submitted && missingTitle}
          onChange={event => set('title', event.target.value)}
        />
        {submitted && missingTitle ? (
          <p className="text-xs text-destructive">일정 이름을 입력하세요.</p>
        ) : null}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">분류</legend>
        <div className="grid grid-cols-3 gap-1.5">
          {SCHEDULE_CATEGORIES.map(category => {
            const selected = draft.category === category.id;
            return (
              <label
                key={category.id}
                className={cn(
                  'flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-2 text-xs font-medium has-focus-visible:ring-2 has-focus-visible:ring-ring/60',
                  selected ? 'border-primary bg-cream-soft' : 'border-hairline'
                )}
              >
                <input
                  type="radio"
                  name="event-category"
                  value={category.id}
                  checked={selected}
                  onChange={() => set('category', category.id)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    'size-2 shrink-0 rounded-full',
                    SCHEDULE_COLOR_CLASS[category.id].dot
                  )}
                />
                {category.label}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="event-start">시작일</Label>
          <Input
            id="event-start"
            type="date"
            value={draft.startDate}
            aria-invalid={submitted && missingDate}
            onChange={event =>
              setDraft(current => ({
                ...current,
                startDate: event.target.value,
                endDate:
                  !current.endDate || current.endDate < event.target.value
                    ? event.target.value
                    : current.endDate,
              }))
            }
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="event-end">종료일</Label>
          <Input
            id="event-end"
            type="date"
            value={draft.endDate}
            min={draft.startDate || undefined}
            aria-invalid={endBeforeStart}
            onChange={event => set('endDate', event.target.value)}
          />
        </div>
        {endBeforeStart ? (
          <p className="col-span-2 text-xs text-destructive">
            종료일은 시작일과 같은 날이거나 그 이후로 고르세요.
          </p>
        ) : null}
        {submitted && missingDate ? (
          <p className="col-span-2 text-xs text-destructive">
            시작일을 고르세요.
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Checkbox
            id="event-all-day"
            checked={draft.allDay}
            onCheckedChange={checked => set('allDay', checked === true)}
          />
          <Label htmlFor="event-all-day">하루 종일</Label>
        </div>
        {!draft.allDay ? (
          <div className="flex items-center gap-2">
            <Label htmlFor="event-time" className="text-sm">
              시작 시간
            </Label>
            <Input
              id="event-time"
              type="time"
              className="w-32"
              value={draft.startTime}
              onChange={event => set('startTime', event.target.value)}
            />
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="event-vendor">업체 · 연락처 (선택)</Label>
        <Input
          id="event-vendor"
          value={draft.vendor}
          maxLength={120}
          autoComplete="off"
          onChange={event => set('vendor', event.target.value)}
        />
      </div>

      {!editing ? (
        <div className="flex flex-col gap-2 rounded-md bg-surface px-3 py-3">
          <div className="flex items-center gap-2">
            <Checkbox
              id="event-add-cost"
              checked={draft.addCost}
              onCheckedChange={checked => set('addCost', checked === true)}
            />
            <Label htmlFor="event-add-cost">부대비용에도 추가</Label>
          </div>
          {draft.addCost ? (
            <AmountInput
              ariaLabel="예상 금액"
              value={draft.costAmount}
              onChange={amount => set('costAmount', amount)}
              showHint
            />
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="event-memo">메모 (선택)</Label>
        <Textarea
          id="event-memo"
          rows={2}
          maxLength={200}
          value={draft.memo}
          onChange={event => set('memo', event.target.value)}
        />
      </div>

      {overlaps.length > 0 ? (
        <div
          role="status"
          className="flex flex-col gap-1 rounded-md border border-amber-700/30 bg-amber-50 px-3 py-2 text-sm dark:bg-amber-950/40"
        >
          <StatusBadge tone="warning">확인 필요</StatusBadge>
          <p>
            같은 날{' '}
            {overlaps
              .map(
                event =>
                  `'${event.title}'(${formatShortDate(event.startDate, false)})`
              )
              .join(', ')}{' '}
            일정이 있어요. 그래도 저장할 수 있습니다.
          </p>
        </div>
      ) : null}

      <DialogFooter className="gap-2">
        {editing ? (
          <Button
            type="button"
            variant="destructive"
            className="sm:mr-auto"
            onClick={() => onDelete(editing.id)}
          >
            삭제
          </Button>
        ) : null}
        <Button type="button" variant="outline" onClick={onCancel}>
          취소
        </Button>
        <Button type="submit">저장</Button>
      </DialogFooter>
    </form>
  );
}
