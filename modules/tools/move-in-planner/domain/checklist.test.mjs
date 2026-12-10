import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateChecklistProgress,
  MOVING_CHECKLIST_STAGES,
  pickNextTodos,
  removeChecklistItem,
  restoreChecklistItems,
  toggleChecklistId,
} from '../public.ts';

test('체크리스트 템플릿은 네 단계를 정해진 순서와 항목 수로 제공한다', () => {
  assert.deepEqual(
    MOVING_CHECKLIST_STAGES.map(stage => [stage.title, stage.items.length]),
    [
      ['계약 전', 4],
      ['잔금·입주 준비', 13],
      ['이사 당일', 6],
      ['이사 후', 5],
    ]
  );
});

test('체크리스트 항목 id는 단계 전체에서 겹치지 않는다', () => {
  const ids = MOVING_CHECKLIST_STAGES.flatMap(stage =>
    stage.items.map(item => item.id)
  );
  assert.equal(new Set(ids).size, ids.length);
});

test('진행률은 사용자 항목을 포함해 단계별·전체로 계산한다', () => {
  const progress = calculateChecklistProgress({
    completedIds: [
      'registry-check',
      'contract-terms',
      'deposit-guarantee',
      'mover-quote',
      'my-todo',
    ],
    customItems: [
      { id: 'my-todo', stageId: 'before-contract', label: '관리사무소 방문' },
      { id: 'my-todo-2', stageId: 'moving-day', label: '점심 준비' },
    ],
    hiddenIds: [],
  });

  assert.deepEqual(
    progress.stages.map(stage => ({
      id: stage.stageId,
      done: stage.doneCount,
      total: stage.totalCount,
      status: stage.status,
    })),
    [
      { id: 'before-contract', done: 5, total: 5, status: 'done' },
      { id: 'prepare', done: 0, total: 13, status: 'not-started' },
      { id: 'moving-day', done: 0, total: 7, status: 'not-started' },
      { id: 'after-move', done: 0, total: 5, status: 'not-started' },
    ]
  );
  assert.equal(progress.doneCount, 5);
  assert.equal(progress.totalCount, 30);
  assert.equal(progress.percent, 17);
});

test('다음 할 일은 완료한 단계를 건너뛰고 남은 항목을 순서대로 고른다', () => {
  const progress = calculateChecklistProgress({
    completedIds: [
      'registry-check',
      'contract-terms',
      'deposit-guarantee',
      'mover-quote',
      'notify-landlord',
    ],
    customItems: [],
    hiddenIds: [],
  });

  assert.deepEqual(
    pickNextTodos(progress, 3).map(entry => entry.label),
    ['이사 날짜 확정·계약', '새집 실측과 가구 배치', '입주청소·시공 예약']
  );
});

test('완료 체크를 두 번 누르면 원래 상태로 돌아간다', () => {
  const once = toggleChecklistId([], 'meter-photos');
  assert.deepEqual(once, ['meter-photos']);
  assert.deepEqual(toggleChecklistId(once, 'meter-photos'), []);
});

const stageOf = (checklist, stageId) =>
  calculateChecklistProgress(checklist).stages.find(
    stage => stage.stageId === stageId
  );

test('삭제한 기본 항목은 목록·진행률·다음 할 일에서 빠진다', () => {
  const checklist = removeChecklistItem(
    { completedIds: ['contract-terms'], customItems: [], hiddenIds: [] },
    'registry-check'
  );
  const progress = calculateChecklistProgress(checklist);

  assert.deepEqual(
    {
      stage: [progress.stages[0].doneCount, progress.stages[0].totalCount],
      hiddenIds: progress.stages[0].hiddenIds,
      total: progress.totalCount,
      next: pickNextTodos(progress, 1).map(entry => entry.id),
    },
    {
      stage: [1, 3],
      hiddenIds: ['registry-check'],
      total: 27,
      next: ['deposit-guarantee'],
    }
  );
});

test('삭제한 기본 항목을 되돌리면 완료 여부와 자리가 그대로 돌아온다', () => {
  const before = {
    completedIds: ['contract-terms'],
    customItems: [],
    hiddenIds: [],
  };
  const removed = removeChecklistItem(before, 'contract-terms');

  assert.equal(stageOf(removed, 'before-contract').doneCount, 0);
  assert.deepEqual(restoreChecklistItems(removed, ['contract-terms']), before);
});

test('한 단계의 항목만 되돌리면 다른 단계에서 삭제한 항목은 그대로다', () => {
  const removed = {
    completedIds: [],
    customItems: [],
    hiddenIds: ['registry-check', 'meter-photos'],
  };
  const restored = restoreChecklistItems(
    removed,
    stageOf(removed, 'before-contract').hiddenIds
  );

  assert.deepEqual(restored.hiddenIds, ['meter-photos']);
});

test('직접 추가한 항목을 삭제하면 완료 기록까지 지운다', () => {
  assert.deepEqual(
    removeChecklistItem(
      {
        completedIds: ['my-todo', 'registry-check'],
        customItems: [{ id: 'my-todo', stageId: 'prepare', label: '방문' }],
        hiddenIds: [],
      },
      'my-todo'
    ),
    { completedIds: ['registry-check'], customItems: [], hiddenIds: [] }
  );
});
