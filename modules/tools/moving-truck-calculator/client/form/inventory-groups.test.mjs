import assert from 'node:assert/strict';
import test from 'node:test';
import { AUTO_OPEN_ROWS, groupRowsBySpace } from './inventory-groups.ts';

const makeRows = (...spaceIds) =>
  spaceIds.map((spaceId, index) => ({
    id: `row-${index}`,
    spaceId,
    quantity: 2,
  }));
const openSpaces = (rows, overrides = {}, invalid = []) =>
  groupRowsBySpace(rows, overrides, new Set(invalid))
    .filter(({ open }) => open)
    .map(({ spaceId }) => spaceId);

const LONG = makeRows(
  'kitchen',
  ...Array.from({ length: AUTO_OPEN_ROWS }, () => 'living'),
  'laundry'
);

test('담은 순서와 상관없이 공간 순서로 묶고 수량을 더한다', () => {
  const groups = groupRowsBySpace(
    makeRows('kitchen', 'living', 'kitchen'),
    {},
    new Set()
  );
  assert.deepEqual(
    groups.map(({ label, quantity }) => [label, quantity]),
    [
      ['거실', 2],
      ['주방', 4],
    ]
  );
});

test('짐이 적으면 모든 공간을 펼친다', () => {
  assert.deepEqual(openSpaces(makeRows('living', 'kitchen')), [
    'living',
    'kitchen',
  ]);
});

test('짐이 많으면 마지막에 담은 공간만 펼친다', () => {
  assert.deepEqual(openSpaces(LONG), ['laundry']);
});

test('직접 펼치거나 접은 공간은 그대로 두되 고칠 값이 있으면 펼친다', () => {
  const overrides = { living: true, laundry: false, kitchen: false };
  assert.deepEqual(openSpaces(LONG, overrides), ['living']);
  assert.deepEqual(openSpaces(LONG, overrides, ['row-0']), [
    'living',
    'kitchen',
  ]);
});
