import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addPermitTodos,
  createEmptyPlannerState,
  calculateChecklistProgress,
  removeChecklistItem,
} from '../public.ts';

test('매수자용 항목을 선택하면 기존 완료 상태를 보존하고 삭제한 항목만 다시 추가한다', () => {
  const original = createEmptyPlannerState().checklist;
  original.completedIds = ['contract-terms'];
  const added = addPermitTodos(original);
  const progress = calculateChecklistProgress(added);
  assert.equal(progress.doneCount, 1);
  assert.deepEqual(
    progress.stages[0].entries
      .filter(item => item.custom)
      .map(item => item.label),
    [
      '토지거래허가 대상 여부 확인',
      '관할 시·군·구에 허가 신청 및 허가증 확인',
      '기존 임차인 퇴거일 확인',
      '실거주 의무와 입주 기한 확인',
    ]
  );
  assert.deepEqual(addPermitTodos(added), added);
  const partial = removeChecklistItem(added, added.customItems.at(-1).id);
  assert.deepEqual(addPermitTodos(partial), added);
});
