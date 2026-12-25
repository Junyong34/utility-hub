import assert from 'node:assert/strict';
import test from 'node:test';

import { normalizeInventory } from '../../domain/inventory.ts';
import { MAX_TOTAL_UNITS } from '../../domain/limits.ts';
import { FIXTURE_DATA, T01_DRAFT } from '../../domain/test-fixtures.ts';
import { describeExclusionChanges, findCommitError } from './draft-commit.ts';
import { addRow, setExcluded, setQuantity } from './draft-editing.ts';

const [ROW] = T01_DRAFT.rows;
const check = draft => normalizeInventory(draft, FIXTURE_DATA, 'original');
const countIssues = draft => {
  const checked = check(draft);
  return checked.ok ? 0 : checked.issues.length;
};
const change = (before, after) =>
  findCommitError(check(after), countIssues(before));
/** 행마다 수량을 정한 목록. */
const withQuantities = (...quantities) =>
  quantities.reduce(
    (draft, quantity, index) =>
      addRow(draft, { ...ROW, id: `row-${index}`, quantity }),
    { ...T01_DRAFT, rows: [] }
  );

test('전체 한도까지는 받고 하나라도 넘으면 한도를 알리며 거절한다', () => {
  const full = withQuantities(200, 200, MAX_TOTAL_UNITS - 400);
  assert.equal(change(T01_DRAFT, full), null);

  const over = setQuantity(full, 'row-2', MAX_TOTAL_UNITS - 399);
  assert.match(change(full, over), new RegExp(`${MAX_TOTAL_UNITS}개까지`));
});

test('잘못된 값이 새로 생기는 수정은 확인할 값이 있다고 알리며 거절한다', () => {
  const broken = {
    ...T01_DRAFT,
    rows: [{ ...ROW, size: { ...ROW.size, widthMm: 0 } }],
  };
  assert.match(change(T01_DRAFT, broken), /확인이 필요한 값/);
});

test('이미 한도를 넘은 목록도 수량을 줄이는 수정은 받는다', () => {
  const over = withQuantities(200, 200, 200);
  assert.ok(countIssues(over) > 0);
  assert.equal(change(over, setQuantity(over, 'row-0', 150)), null);
});

test('담은 수량을 줄여 제외 수량이 함께 줄면 짐 이름과 앞뒤 수량을 알린다', () => {
  const before = setExcluded(setQuantity(T01_DRAFT, ROW.id, 5), ROW.id, 4);
  const after = setQuantity(before, ROW.id, 2);
  assert.equal(
    describeExclusionChanges(before, after),
    `짐 줄여 보기의 제외 수량도 맞췄어요: ${ROW.name} 4개 → 2개`
  );
});

test('제외 수량이 그대로인 수정에는 안내가 없다', () => {
  const before = setExcluded(setQuantity(T01_DRAFT, ROW.id, 5), ROW.id, 1);
  assert.equal(
    describeExclusionChanges(before, setQuantity(before, ROW.id, 3)),
    null
  );
});
