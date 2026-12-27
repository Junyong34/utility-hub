import assert from 'node:assert/strict';
import test from 'node:test';
import {
  countWrappedRows,
  shouldCollapseSlotsToSelect,
} from './slot-selector-layout.ts';

test('countWrappedRows_groups_items_within_tolerance_into_same_row', () => {
  assert.equal(countWrappedRows([]), 0);
  assert.equal(countWrappedRows([0, 1, 2, 0]), 1);
  assert.equal(countWrappedRows([0, 1, 50, 52, 100, 101]), 3);
  assert.equal(countWrappedRows([100, 0, 50, 2, 51]), 3);
});

test('shouldCollapseSlotsToSelect_keeps_buttons_for_two_or_fewer_slots', () => {
  assert.equal(
    shouldCollapseSlotsToSelect({
      slotCount: 2,
      rowCount: 4,
      buttonsHeight: 200,
      availableStageHeight: 400,
      otherHeaderHeight: 150,
      minBodyHeight: 300,
    }),
    false
  );
});

test('shouldCollapseSlotsToSelect_keeps_buttons_when_three_slots_fit_within_two_rows_and_height', () => {
  assert.equal(
    shouldCollapseSlotsToSelect({
      slotCount: 3,
      rowCount: 2,
      buttonsHeight: 94,
      availableStageHeight: 560,
      otherHeaderHeight: 140,
      minBodyHeight: 288,
    }),
    false
  );
});

test('shouldCollapseSlotsToSelect_collapses_when_rows_exceed_two', () => {
  assert.equal(
    shouldCollapseSlotsToSelect({
      slotCount: 9,
      rowCount: 5,
      buttonsHeight: 244,
      availableStageHeight: 900,
      otherHeaderHeight: 120,
      minBodyHeight: 288,
    }),
    true
  );
});

test('shouldCollapseSlotsToSelect_collapses_when_two_rows_overflow_available_stage_height', () => {
  assert.equal(
    shouldCollapseSlotsToSelect({
      slotCount: 3,
      rowCount: 2,
      buttonsHeight: 94,
      availableStageHeight: 500,
      otherHeaderHeight: 140,
      minBodyHeight: 288,
    }),
    true
  );
});

test('shouldCollapseSlotsToSelect_ignores_height_check_when_stage_height_is_unavailable', () => {
  assert.equal(
    shouldCollapseSlotsToSelect({
      slotCount: 3,
      rowCount: 2,
      buttonsHeight: 94,
      availableStageHeight: null,
      otherHeaderHeight: 140,
      minBodyHeight: 288,
    }),
    false
  );
});
