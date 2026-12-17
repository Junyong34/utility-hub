import assert from 'node:assert/strict';
import test from 'node:test';

import {
  APARTMENT_LIST_PAGE_SIZE,
  paginateApartmentList,
  resolveVisibleCountForItem,
} from './list-pagination.ts';

function makeItems(count) {
  return Array.from({ length: count }, (_, index) => ({
    id: `apt-${index + 1}`,
    order: index + 1,
  }));
}

test('paginateApartmentList_returns_first_page_when_items_exceed_page_size', () => {
  const items = makeItems(55);
  const page = paginateApartmentList(items, APARTMENT_LIST_PAGE_SIZE);

  assert.equal(APARTMENT_LIST_PAGE_SIZE, 20);
  assert.equal(page.visibleItems.length, 20);
  assert.deepEqual(
    page.visibleItems.map(item => item.id),
    items.slice(0, 20).map(item => item.id)
  );
  assert.equal(page.visibleCount, 20);
  assert.equal(page.totalCount, 55);
  assert.equal(page.remainingCount, 35);
  assert.equal(page.nextBatchCount, 20);
  assert.equal(page.hasMore, true);
});

test('paginateApartmentList_appends_requested_count_and_caps_next_batch_on_last_page', () => {
  const items = makeItems(29);
  const page = paginateApartmentList(items, 20);

  assert.equal(page.visibleCount, 20);
  assert.equal(page.totalCount, 29);
  assert.equal(page.remainingCount, 9);
  assert.equal(page.nextBatchCount, 9);
  assert.equal(page.hasMore, true);

  const nextPage = paginateApartmentList(items, 40);
  assert.equal(nextPage.visibleItems.length, 29);
  assert.equal(nextPage.visibleCount, 29);
  assert.equal(nextPage.remainingCount, 0);
  assert.equal(nextPage.nextBatchCount, 0);
  assert.equal(nextPage.hasMore, false);
});

test('paginateApartmentList_handles_exact_page_size_and_smaller_totals', () => {
  const exactItems = makeItems(20);
  const exactPage = paginateApartmentList(exactItems, 20);

  assert.equal(exactPage.visibleItems.length, 20);
  assert.equal(exactPage.visibleCount, 20);
  assert.equal(exactPage.remainingCount, 0);
  assert.equal(exactPage.nextBatchCount, 0);
  assert.equal(exactPage.hasMore, false);

  const smallItems = makeItems(7);
  const smallPage = paginateApartmentList(smallItems, 20);
  assert.equal(smallPage.visibleItems.length, 7);
  assert.equal(smallPage.visibleCount, 7);
  assert.equal(smallPage.totalCount, 7);
  assert.equal(smallPage.hasMore, false);
});

test('paginateApartmentList_returns_empty_page_for_empty_items', () => {
  const page = paginateApartmentList([], 20);

  assert.deepEqual(page, {
    visibleItems: [],
    visibleCount: 0,
    totalCount: 0,
    remainingCount: 0,
    nextBatchCount: 0,
    hasMore: false,
  });
});

test('paginateApartmentList_clamps_requested_count_below_page_size_up_to_page_size', () => {
  const items = makeItems(35);
  const page = paginateApartmentList(items, 5);

  assert.equal(page.visibleCount, 20);
  assert.equal(page.visibleItems.length, 20);
  assert.equal(page.remainingCount, 15);
  assert.equal(page.nextBatchCount, 15);
  assert.equal(page.hasMore, true);
});

test('resolveVisibleCountForItem_keeps_current_count_when_item_is_within_current_page', () => {
  const items = makeItems(150);

  const result = resolveVisibleCountForItem(
    items,
    40,
    item => item.id === 'apt-25'
  );

  assert.equal(result, 40);
});

test('resolveVisibleCountForItem_expands_to_page_size_multiple_when_item_is_outside_current_page', () => {
  const items = makeItems(150);

  // index = 100 (apt-101) -> page boundary 120
  assert.equal(
    resolveVisibleCountForItem(items, 20, item => item.id === 'apt-101'),
    120
  );

  // index = 20 (apt-21) -> page boundary 40
  assert.equal(
    resolveVisibleCountForItem(items, 20, item => item.id === 'apt-21'),
    40
  );
});

test('resolveVisibleCountForItem_keeps_current_count_when_item_is_not_found', () => {
  const items = makeItems(50);

  const result = resolveVisibleCountForItem(
    items,
    20,
    item => item.id === 'apt-999'
  );

  assert.equal(result, 20);
});
