'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { RotateCcwIcon, Trash2Icon } from 'lucide-react';

import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import { cn } from '@/shared/ui/class-names';
import { Input } from '@/shared/ui/input';
import { StatusBadge } from '@/shared/ui/status-badge';
import { Textarea } from '@/shared/ui/textarea';
import {
  CHECKLIST_MEMO_MAX_LENGTH,
  calculateChecklistProgress,
  removeChecklistItem,
  restoreChecklistItems,
  toggleChecklistId,
  type ChecklistEntry,
  type ChecklistStageId,
  type StageProgress,
} from '../../public';
import { ProgressBar } from '../../ui/planner/ProgressBar';
import { createItemId } from './ids';
import { PermitTasks } from './PermitTasks';
import { PlannerScreenIntro } from './PlannerScreenIntro';
import { usePlanner } from './PlannerProvider';

const STATUS_TONE = {
  done: { tone: 'ok', label: '완료' },
  'in-progress': { tone: 'warning', label: '진행 중' },
  'not-started': { tone: 'neutral', label: '시작 전' },
} as const;

function StageCard({ stage }: { stage: StageProgress }) {
  const { update } = usePlanner();
  const [draft, setDraft] = useState('');
  /** 방금 삭제한 기본 항목. 있던 자리에 되돌리기 줄을 보여준다. */
  const [removed, setRemoved] = useState<{
    id: string;
    label: string;
    index: number;
  } | null>(null);
  const status = STATUS_TONE[stage.status];

  const toggle = (id: string) =>
    update(current => ({
      ...current,
      checklist: {
        ...current.checklist,
        completedIds: toggleChecklistId(current.checklist.completedIds, id),
      },
    }));
  const addCustom = (stageId: ChecklistStageId, label: string) =>
    update(current => ({
      ...current,
      checklist: {
        ...current.checklist,
        customItems: [
          ...current.checklist.customItems,
          { id: createItemId('todo'), stageId, label },
        ],
      },
    }));
  const remove = (entry: ChecklistEntry, index: number) => {
    update(current => ({
      ...current,
      checklist: removeChecklistItem(current.checklist, entry.id),
    }));
    setRemoved(
      entry.custom ? null : { id: entry.id, label: entry.label, index }
    );
  };
  const restore = (ids: readonly string[]) => {
    update(current => ({
      ...current,
      checklist: restoreChecklistItems(current.checklist, ids),
    }));
    setRemoved(null);
  };

  const undoRow =
    removed && stage.hiddenIds.includes(removed.id) ? (
      <li
        key="removed"
        className="flex items-center justify-between gap-3 py-2 text-sm text-muted-foreground"
      >
        <span role="status">‘{removed.label}’ 삭제함</span>
        <Button
          type="button"
          variant="outline"
          size="xs"
          autoFocus
          onClick={() => restore([removed.id])}
        >
          되돌리기
        </Button>
      </li>
    ) : null;
  const rows = stage.entries.map((entry, index) => (
    <li key={entry.id} className="flex items-center gap-3 py-2.5">
      <Checkbox
        id={`todo-${entry.id}`}
        checked={entry.done}
        onCheckedChange={() => toggle(entry.id)}
      />
      <label
        htmlFor={`todo-${entry.id}`}
        className={cn(
          'flex-1 text-sm',
          entry.done && 'text-muted-foreground line-through'
        )}
      >
        {entry.label}
        {entry.note ? (
          <span className="ml-1 text-xs text-muted-foreground">
            ({entry.note})
          </span>
        ) : null}
      </label>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        onClick={() => remove(entry, index)}
        aria-label={`${entry.label} 삭제`}
      >
        <Trash2Icon aria-hidden="true" />
      </Button>
    </li>
  ));

  if (undoRow && removed) {
    rows.splice(removed.index, 0, undoRow);
  }

  return (
    <section
      aria-labelledby={`stage-${stage.stageId}`}
      className="rounded-lg border border-hairline-soft bg-card px-4 py-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id={`stage-${stage.stageId}`} className="font-semibold">
            {stage.order}. {stage.title}
          </h2>
          {stage.period ? (
            <p className="text-xs text-muted-foreground">{stage.period}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
          <span className="text-xs text-muted-foreground tabular-nums">
            {stage.doneCount} / {stage.totalCount}
          </span>
        </div>
      </div>
      <ProgressBar
        percent={stage.percent}
        label={`${stage.title} 진행률`}
        className="mt-3"
      />
      <ul className="mt-3 flex flex-col divide-y divide-hairline-soft">
        {rows}
      </ul>
      {stage.hiddenIds.length > 0 ? (
        <Button
          type="button"
          variant="ghost"
          size="xs"
          className="mt-1 text-muted-foreground"
          onClick={() => restore(stage.hiddenIds)}
        >
          <RotateCcwIcon aria-hidden="true" />
          삭제한 기본 항목 {stage.hiddenIds.length}개 되돌리기
        </Button>
      ) : null}
      {stage.stageId === 'before-contract' ? <PermitTasks /> : null}
      <form
        className="mt-2 flex gap-2"
        onSubmit={event => {
          event.preventDefault();
          if (!draft.trim()) return;
          addCustom(stage.stageId, draft.trim());
          setDraft('');
        }}
      >
        <Input
          aria-label={`${stage.title} 할 일 추가`}
          placeholder="할 일 직접 추가"
          value={draft}
          maxLength={80}
          onChange={event => setDraft(event.target.value)}
          className="h-9"
        />
        <Button type="submit" variant="outline" size="sm">
          추가
        </Button>
      </form>
    </section>
  );
}

function ChecklistMemo() {
  const { state, update } = usePlanner();
  const { memo } = state.checklist;

  return (
    <section
      aria-labelledby="todo-memo-title"
      className="min-w-0 rounded-lg border border-hairline-soft bg-card p-4 lg:sticky lg:top-24 lg:order-last lg:self-start xl:top-28"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 id="todo-memo-title" className="font-semibold">
          <label htmlFor="todo-memo">메모</label>
        </h2>
        <span className="text-xs text-muted-foreground tabular-nums">
          {memo.length.toLocaleString('ko-KR')} /{' '}
          {CHECKLIST_MEMO_MAX_LENGTH.toLocaleString('ko-KR')}자
        </span>
      </div>
      <Textarea
        id="todo-memo"
        aria-describedby="todo-memo-hint"
        className="max-h-[45dvh] resize-y lg:min-h-56"
        placeholder="업체 연락처나 준비물을 적어 두세요."
        maxLength={CHECKLIST_MEMO_MAX_LENGTH}
        value={memo}
        onChange={event => {
          const value = event.target.value;
          update(current => ({
            ...current,
            checklist: { ...current.checklist, memo: value },
          }));
        }}
      />
      <p id="todo-memo-hint" className="mt-2 text-xs text-muted-foreground">
        보고서에 할 일과 함께 인쇄돼요.
      </p>
    </section>
  );
}

/** 할 일: 계약 전 → 잔금·입주 준비 → 이사 당일 → 이사 후 */
export function TodoScreen() {
  const { state } = usePlanner();
  const progress = useMemo(
    () => calculateChecklistProgress(state.checklist),
    [state.checklist]
  );

  return (
    <div className="flex flex-col gap-4">
      <PlannerScreenIntro
        description={
          <>
            단계별로 체크해요. 행정 절차 설명과 공식 신청 링크는{' '}
            <Link
              href="/moving"
              className="text-primary-deep underline-offset-4 hover:underline dark:text-primary"
            >
              입주·이사 준비 안내
            </Link>
            에서 볼 수 있어요.
          </>
        }
      />
      <div className="rounded-lg border border-hairline bg-cream-soft px-4 py-3">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">전체 진행률</span>
          <span className="tabular-nums" data-testid="todo-total-progress">
            {progress.doneCount} / {progress.totalCount} · {progress.percent}%
          </span>
        </div>
        <ProgressBar
          percent={progress.percent}
          label="할 일 전체 진행률"
          className="mt-2"
        />
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <ChecklistMemo />
        <div className="flex min-w-0 flex-col gap-4">
          {progress.stages.map(stage => (
            <StageCard key={stage.stageId} stage={stage} />
          ))}
        </div>
      </div>
    </div>
  );
}
