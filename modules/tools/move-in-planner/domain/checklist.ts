import { MOVING_CHECKLIST_STAGES } from './checklist-template.ts';
import type { ChecklistStageId, PlannerState } from './planner-types.ts';

const PERMIT_TODOS = [
  ['permit-scope', '토지거래허가 대상 여부 확인'],
  ['permit-application', '관할 시·군·구에 허가 신청 및 허가증 확인'],
  ['permit-tenant', '기존 임차인 퇴거일 확인'],
  ['permit-residence', '실거주 의무와 입주 기한 확인'],
] as const;

/** 매수자가 선택한 경우에만 추가해 기존 플래너의 진행률을 유지한다. */
export function addPermitTodos(
  checklist: PlannerState['checklist']
): PlannerState['checklist'] {
  const existing = new Set(checklist.customItems.map(item => item.id));
  const additions = PERMIT_TODOS.filter(([id]) => !existing.has(id)).map(
    ([id, label]) => ({
      id,
      label,
      stageId: 'before-contract' as const,
    })
  );
  return {
    ...checklist,
    customItems: [...checklist.customItems, ...additions],
  };
}

export interface ChecklistEntry {
  id: string;
  stageId: ChecklistStageId;
  label: string;
  note?: string;
  custom: boolean;
  done: boolean;
}

export type StageStatus = 'not-started' | 'in-progress' | 'done';

export interface StageProgress {
  stageId: ChecklistStageId;
  order: number;
  title: string;
  period?: string;
  entries: ChecklistEntry[];
  /** 이 단계에서 삭제한 기본 항목 id */
  hiddenIds: string[];
  doneCount: number;
  totalCount: number;
  percent: number;
  status: StageStatus;
}

export interface ChecklistProgress {
  stages: StageProgress[];
  doneCount: number;
  totalCount: number;
  percent: number;
}

function toPercent(done: number, total: number): number {
  return total === 0 ? 0 : Math.round((done / total) * 100);
}

function toStatus(done: number, total: number): StageStatus {
  if (total > 0 && done === total) return 'done';
  return done === 0 ? 'not-started' : 'in-progress';
}

/** 기본 템플릿(삭제한 항목 제외) + 사용자 항목을 단계별로 묶고 진행률을 계산한다. */
export function calculateChecklistProgress(
  checklist: PlannerState['checklist']
): ChecklistProgress {
  const completed = new Set(checklist.completedIds);
  const hidden = new Set(checklist.hiddenIds);

  const stages = MOVING_CHECKLIST_STAGES.map(stage => {
    const entries: ChecklistEntry[] = [
      ...stage.items
        .filter(item => !hidden.has(item.id))
        .map(item => ({
          id: item.id,
          stageId: stage.id,
          label: item.label,
          note: item.note,
          custom: false,
          done: completed.has(item.id),
        })),
      ...checklist.customItems
        .filter(item => item.stageId === stage.id)
        .map(item => ({
          id: item.id,
          stageId: stage.id,
          label: item.label,
          custom: true,
          done: completed.has(item.id),
        })),
    ];
    const doneCount = entries.filter(entry => entry.done).length;

    return {
      stageId: stage.id,
      order: stage.order,
      title: stage.title,
      period: stage.period,
      entries,
      hiddenIds: stage.items
        .filter(item => hidden.has(item.id))
        .map(item => item.id),
      doneCount,
      totalCount: entries.length,
      percent: toPercent(doneCount, entries.length),
      status: toStatus(doneCount, entries.length),
    };
  });

  const doneCount = stages.reduce((sum, stage) => sum + stage.doneCount, 0);
  const totalCount = stages.reduce((sum, stage) => sum + stage.totalCount, 0);

  return {
    stages,
    doneCount,
    totalCount,
    percent: toPercent(doneCount, totalCount),
  };
}

/** 단계 순서대로 아직 하지 않은 항목을 앞에서부터 고른다 (현황판 "이번 주 할 일"). */
export function pickNextTodos(
  progress: ChecklistProgress,
  limit = 3
): ChecklistEntry[] {
  return progress.stages
    .flatMap(stage => stage.entries)
    .filter(entry => !entry.done)
    .slice(0, limit);
}

/** 완료 체크를 켜고 끈다. */
export function toggleChecklistId(
  completedIds: readonly string[],
  id: string
): string[] {
  return completedIds.includes(id)
    ? completedIds.filter(value => value !== id)
    : [...completedIds, id];
}

/**
 * 항목을 목록에서 삭제한다. 사용자 항목은 지우고, 기본 항목은 되돌릴 수 있게
 * 완료 여부를 남긴 채 숨긴다.
 */
export function removeChecklistItem(
  checklist: PlannerState['checklist'],
  id: string
): PlannerState['checklist'] {
  if (checklist.customItems.some(item => item.id === id)) {
    return {
      ...checklist,
      completedIds: checklist.completedIds.filter(value => value !== id),
      customItems: checklist.customItems.filter(item => item.id !== id),
    };
  }

  return checklist.hiddenIds.includes(id)
    ? checklist
    : { ...checklist, hiddenIds: [...checklist.hiddenIds, id] };
}

/** 삭제한 기본 항목을 원래 자리로 되돌린다. */
export function restoreChecklistItems(
  checklist: PlannerState['checklist'],
  ids: readonly string[]
): PlannerState['checklist'] {
  return {
    ...checklist,
    hiddenIds: checklist.hiddenIds.filter(id => !ids.includes(id)),
  };
}
