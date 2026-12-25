import assert from 'node:assert/strict';
import test from 'node:test';

import {
  FIXTURE_DATA,
  T01_DRAFT,
  T13_DRAFT,
} from '../../domain/test-fixtures.ts';
import { MOVING_DATA } from '../../domain/data.ts';
import {
  addOrMergeRow,
  addRow,
  addUnmeasured,
  addVariantRow,
  applyExclusions,
  chooseBoxState,
  clearExclusions,
  countPieces,
  countReduceFilterRows,
  countUnmeasured,
  createOwnSizeRow,
  createEmptyDraft,
  excludeDisposalPlanned,
  filterReduceRows,
  hasPossibleWasherDuplicate,
  listExclusionChanges,
  promoteUnmeasuredToRow,
  reconcileWithData,
  removeRow,
  removeUnmeasured,
  replaceRow,
  restoreRows,
  restoreUnmeasured,
  setDisposalPlanned,
  setExcluded,
  setQuantity,
  setSeparateTransport,
  setUnmeasuredQuantity,
} from './draft-editing.ts';

const [CUBE] = FIXTURE_DATA.items;
const [CUBE_VARIANT] = CUBE.variants;
const [BOX_ROW] = T13_DRAFT.rows;
const EMPTY = createEmptyDraft('fixture-1');
const WITH_BOX = addRow(T01_DRAFT, BOX_ROW);

test('빈 목록은 잔짐을 아직 모르는 상태로 시작한다', () => {
  assert.deepEqual(EMPTY, {
    version: 2,
    dataVersion: 'fixture-1',
    rows: [],
    unmeasured: [],
    boxState: 'unknown',
    excludedByRowId: {},
    pinnedCombinationId: null,
  });
});

test('미측정 짐을 추가·수량 수정·삭제 취소하고 실측 시 계산 행으로 옮긴다', () => {
  const item = {
    id: 'um-1',
    spaceId: 'small-bedroom',
    itemId: 'fixture-cube',
    name: '가상 정육면체',
    quantity: 1,
  };
  const added = addUnmeasured(EMPTY, item);
  assert.equal(countUnmeasured(added), 1);

  const scaled = setUnmeasuredQuantity(added, 'um-1', 2);
  assert.equal(countUnmeasured(scaled), 2);
  assert.deepEqual(scaled.rows, []);

  const { draft: afterRemove, removed } = removeUnmeasured(scaled, 'um-1');
  assert.equal(countUnmeasured(afterRemove), 0);
  assert.deepEqual(restoreUnmeasured(afterRemove, removed), scaled);

  const promoted = promoteUnmeasuredToRow(scaled, 'um-1', {
    ...T01_DRAFT.rows[0],
    id: 'row-measured',
    quantity: 2,
  });
  assert.deepEqual(promoted.unmeasured, []);
  assert.equal(promoted.rows.length, 1);
  assert.equal(promoted.rows[0].id, 'row-measured');
});

test('같은 카드를 다시 담으면 같은 조건의 행 수량만 늘어난다', () => {
  const first = addVariantRow(EMPTY, CUBE, CUBE_VARIANT, 'a');
  const second = addVariantRow(first.draft, CUBE, CUBE_VARIANT, 'b');

  assert.deepEqual([first.rowId, second.rowId], ['a', 'a']);
  assert.deepEqual(
    second.draft.rows.map(row => [row.id, row.quantity, row.weightGrams]),
    [['a', 2, null]]
  );
});

test('같은 짐을 여러 개 이어 담으면 한 행에 수량을 더한다', () => {
  const [row] = T01_DRAFT.rows;
  const first = addOrMergeRow(EMPTY, { ...row, id: 'a', quantity: 2 });
  const second = addOrMergeRow(first.draft, { ...row, id: 'b', quantity: 3 });

  assert.deepEqual([first.rowId, second.rowId], ['a', 'a']);
  assert.deepEqual(second.draft.rows, [{ ...row, id: 'a', quantity: 5 }]);
});

test('더한 수량이 행의 한도를 넘거나 크기가 다르면 새 행으로 담는다', () => {
  const [row] = T01_DRAFT.rows;
  const full = addOrMergeRow(EMPTY, { ...row, id: 'a', quantity: 199 }).draft;
  const over = addOrMergeRow(full, { ...row, id: 'b', quantity: 2 });
  const resized = addOrMergeRow(full, {
    ...row,
    id: 'c',
    quantity: 1,
    size: { ...row.size, widthMm: row.size.widthMm + 1 },
  });

  assert.deepEqual(
    over.draft.rows.map(({ id, quantity }) => [id, quantity]),
    [
      ['a', 199],
      ['b', 2],
    ]
  );
  assert.equal(resized.rowId, 'c');
});

test('규격이 없는 품목은 대표 참고 크기로 시작하고 모니터는 크기를 비워 둔다', () => {
  const create = id =>
    createOwnSizeRow(
      'new',
      MOVING_DATA.items.find(item => item.id === id)
    );
  assert.ok(create('rug').size.widthMm > 0);
  assert.equal(create('rug').variantId, null);
  assert.equal(create('monitor').size.widthMm, 0);
});

test('박스를 담으면 잔짐을 입력한 상태가 된다', () => {
  const { draft } = addOrMergeRow(EMPTY, BOX_ROW);
  assert.equal(draft.boxState, 'entered');
});

test('무게나 공간을 바꾼 행과는 합치지 않고 새 행으로 담는다', () => {
  const { draft } = addVariantRow(T01_DRAFT, CUBE, CUBE_VARIANT, 'new');

  assert.deepEqual(
    draft.rows.map(row => [row.id, row.quantity]),
    [
      ['row-1', 2],
      ['row-2', 1],
      ['new', 1],
    ]
  );
});

test('행 수량을 줄이면 제외 수량도 남은 수량까지 줄고 바뀐 내용을 알 수 있다', () => {
  const before = setExcluded(T01_DRAFT, 'row-1', 2);
  const after = setQuantity(before, 'row-1', 1);

  assert.deepEqual(after.excludedByRowId, { 'row-1': 1 });
  assert.deepEqual(listExclusionChanges(before, after), [
    { rowId: 'row-1', name: '가상 정육면체', from: 2, to: 1 },
  ]);
});

test('제외 수량은 0부터 원래 수량까지만 남고 0이면 비교안에서 빠진다', () => {
  assert.deepEqual(setExcluded(T01_DRAFT, 'row-1', 9).excludedByRowId, {
    'row-1': 2,
  });
  assert.deepEqual(setExcluded(T01_DRAFT, 'row-1', 0).excludedByRowId, {});
  assert.equal(setExcluded(T01_DRAFT, 'gone', 1), T01_DRAFT);
});

test('별도 운송으로 바꾸면 그 행의 제외 수량을 지운다', () => {
  const after = replaceRow(T01_DRAFT, {
    ...T01_DRAFT.rows[0],
    separateTransport: true,
  });

  assert.deepEqual(after.excludedByRowId, {});
});

test('삭제를 취소하면 순서와 제외 수량까지 그대로 돌아온다', () => {
  const { draft, removed } = removeRow(T01_DRAFT, 'row-1');

  assert.deepEqual(
    draft.rows.map(row => row.id),
    ['row-2']
  );
  assert.deepEqual(draft.excludedByRowId, {});
  assert.deepEqual(restoreRows(draft, removed), T01_DRAFT);
});

test('삭제한 뒤 다른 짐을 고쳐도 취소가 그 수정을 덮지 않는다', () => {
  const { draft, removed } = removeRow(T01_DRAFT, 'row-1');
  const edited = setQuantity(draft, 'row-2', 5);

  assert.deepEqual(
    restoreRows(edited, removed).rows.map(row => [row.id, row.quantity]),
    [
      ['row-1', 2],
      ['row-2', 5],
    ]
  );
});

test('마지막 박스를 지우면 잔짐을 다시 모름으로 두고 취소하면 되돌린다', () => {
  const { draft, removed } = removeRow(WITH_BOX, 'box-1');

  assert.equal(WITH_BOX.boxState, 'entered');
  assert.equal(draft.boxState, 'unknown');
  assert.deepEqual(restoreRows(draft, removed), WITH_BOX);
});

test('잔짐 없음을 고르면 담은 박스만 빠지고 취소할 수 있다', () => {
  const { draft, removed } = chooseBoxState(WITH_BOX, 'none');

  assert.deepEqual([draft.boxState, draft.rows], ['none', T01_DRAFT.rows]);
  assert.deepEqual(restoreRows(draft, removed), WITH_BOX);
});

test('원래대로는 비교안만 지우고 원본 목록을 그대로 둔다', () => {
  const after = clearExclusions(T01_DRAFT);

  assert.equal(after.rows, T01_DRAFT.rows);
  assert.deepEqual(after.excludedByRowId, {});
});

test('제외 적용은 수량을 줄이고 모두 뺀 행을 목록에서 지운다', () => {
  const draft = setExcluded(T01_DRAFT, 'row-2', 1);
  const after = applyExclusions(draft);

  assert.deepEqual(
    after.rows.map(row => [row.id, row.quantity]),
    [['row-1', 1]]
  );
  assert.deepEqual(after.excludedByRowId, {});
});

test('박스를 모두 처분하면 잔짐 없음으로 확정한다', () => {
  const after = applyExclusions(setExcluded(WITH_BOX, 'box-1', 3));

  assert.equal(after.boxState, 'none');
});

test('편집 함수는 받은 목록을 바꾸지 않는다', () => {
  const before = structuredClone(WITH_BOX);

  setQuantity(WITH_BOX, 'row-1', 1);
  setExcluded(WITH_BOX, 'row-1', 2);
  removeRow(WITH_BOX, 'row-1');
  chooseBoxState(WITH_BOX, 'none');
  applyExclusions(WITH_BOX);

  assert.deepEqual(WITH_BOX, before);
});

test('가구와 박스 수에는 별도 운송을 세지 않는다', () => {
  const draft = replaceRow(WITH_BOX, {
    ...T01_DRAFT.rows[1],
    separateTransport: true,
  });

  assert.deepEqual(countPieces(draft), { items: 2, boxes: 3 });
});

test('기준 자료가 그대로면 저장한 목록을 바꾸지 않는다', () => {
  assert.deepEqual(reconcileWithData(T01_DRAFT, FIXTURE_DATA), {
    draft: T01_DRAFT,
    changedRowIds: [],
  });
});

test('기준 규격이 바뀌면 저장한 크기를 직접 입력으로 남기고 확인할 행을 알린다', () => {
  const data = {
    ...FIXTURE_DATA,
    version: 'fixture-2',
    items: [
      {
        ...CUBE,
        variants: [
          { ...CUBE_VARIANT, size: { ...CUBE_VARIANT.size, widthMm: 900 } },
        ],
      },
    ],
  };
  const { draft, changedRowIds } = reconcileWithData(
    { ...WITH_BOX, pinnedCombinationId: 'gone' },
    data
  );

  assert.deepEqual(changedRowIds, ['row-1', 'row-2']);
  assert.deepEqual(
    draft.rows.map(row => [row.variantId, row.size.widthMm]),
    [
      [null, 1000],
      [null, 1000],
      ['fixture-box', 1000],
    ]
  );
  assert.deepEqual(
    [draft.dataVersion, draft.pinnedCombinationId],
    ['fixture-2', null]
  );
});

test('세탁건조타워와 세탁기를 함께 담으면 중복 확인이 필요하다', () => {
  const named = name => ({ ...T01_DRAFT.rows[0], id: name, name });

  assert.deepEqual(
    [
      ['일체형 세탁건조타워', '세탁기'],
      ['일체형 세탁건조타워'],
      ['세탁기', '건조기'],
    ].map(names => hasPossibleWasherDuplicate(names.map(named))),
    [true, false, false]
  );
});

test('폐기 예정과 별도 운송은 상호 배타적이고 폐기 예정 일괄 제외와 필터가 동작한다', () => {
  const withDisposal = setDisposalPlanned(T01_DRAFT, 'row-1', true);
  assert.equal(withDisposal.rows[0].disposalPlanned, true);
  assert.equal(withDisposal.rows[0].separateTransport, false);

  const switchedToSeparate = setSeparateTransport(withDisposal, 'row-1', true);
  assert.equal(switchedToSeparate.rows[0].separateTransport, true);
  assert.equal('disposalPlanned' in switchedToSeparate.rows[0], false);
  assert.deepEqual(switchedToSeparate.excludedByRowId, {});

  const disposalAndSeparate = setDisposalPlanned(
    switchedToSeparate,
    'row-2',
    true
  );
  assert.deepEqual(countReduceFilterRows(disposalAndSeparate.rows), {
    all: 2,
    disposal: 1,
    separate: 1,
  });
  assert.deepEqual(
    filterReduceRows(disposalAndSeparate.rows, 'all').map(r => r.id),
    ['row-1', 'row-2']
  );
  assert.deepEqual(
    filterReduceRows(disposalAndSeparate.rows, 'disposal').map(r => r.id),
    ['row-2']
  );
  assert.deepEqual(
    filterReduceRows(disposalAndSeparate.rows, 'separate').map(r => r.id),
    ['row-1']
  );

  const excluded = excludeDisposalPlanned(disposalAndSeparate);
  assert.deepEqual(excluded.excludedByRowId, { 'row-2': 1 });

  const cleared = setDisposalPlanned(excluded, 'row-2', false);
  assert.equal('disposalPlanned' in cleared.rows[1], false);
});
