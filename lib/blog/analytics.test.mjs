import assert from 'node:assert/strict';
import test from 'node:test';

import {
  BLOG_CARD_VIEW_DWELL_MS,
  BLOG_CLICK_SOURCE_STORAGE_KEY,
  BLOG_CLICK_SOURCE_TTL_MS,
  BLOG_READ_SCROLL_RATIO,
  BLOG_READ_VISIBLE_MS,
  buildBlogCardEventParams,
  buildBlogListViewParams,
  buildBlogPostKey,
  buildBlogPostReadParams,
  getBlogViewportGroup,
  hasReachedReadDepth,
  parseAndMatchBlogClickSource,
  serializeBlogClickSource,
} from './analytics.ts';

test('viewport group and post key helpers classify expected values', () => {
  assert.equal(getBlogViewportGroup(390), 'mobile');
  assert.equal(getBlogViewportGroup(767), 'mobile');
  assert.equal(getBlogViewportGroup(768), 'desktop');
  assert.equal(getBlogViewportGroup(1440), 'desktop');
  assert.equal(
    buildBlogPostKey('investment', 'housing-tax-deduction-changes-2027'),
    'investment/housing-tax-deduction-changes-2027'
  );
});

test('event param builders emit only allowed keys without free-text queries or titles', () => {
  assert.deepEqual(
    buildBlogListViewParams({
      listType: 'search',
      categorySlug: 'all',
      page: 1,
      experimentVariant: 'thumbnail_v1',
      viewportGroup: 'mobile',
    }),
    {
      list_type: 'search',
      category_slug: 'all',
      page: 1,
      experiment_variant: 'thumbnail_v1',
      viewport_group: 'mobile',
    }
  );

  assert.deepEqual(
    buildBlogCardEventParams({
      postKey: 'investment/housing-tax-deduction-changes-2027',
      categorySlug: 'investment',
      listType: 'all',
      page: 1,
      position: 1,
      experimentVariant: 'thumbnail_v1',
      thumbnailKind: 'illustration',
      viewportGroup: 'desktop',
    }),
    {
      post_key: 'investment/housing-tax-deduction-changes-2027',
      category_slug: 'investment',
      list_type: 'all',
      page: 1,
      position: 1,
      experiment_variant: 'thumbnail_v1',
      thumbnail_kind: 'illustration',
      viewport_group: 'desktop',
    }
  );

  assert.deepEqual(
    buildBlogPostReadParams({
      postKey: 'investment/housing-tax-deduction-changes-2027',
      categorySlug: 'investment',
      listType: 'category',
      page: 1,
      position: 2,
      experimentVariant: 'og_baseline',
      thumbnailKind: 'og_auto',
      viewportGroup: 'desktop',
    }),
    {
      post_key: 'investment/housing-tax-deduction-changes-2027',
      category_slug: 'investment',
      list_type: 'category',
      page: 1,
      position: 2,
      experiment_variant: 'og_baseline',
      thumbnail_kind: 'og_auto',
      viewport_group: 'desktop',
    }
  );
});

test('click source serialization matches only the same post within TTL', () => {
  const source = {
    postKey: 'investment/land-transaction-permit-guide',
    listType: 'all',
    page: 1,
    position: 3,
    experimentVariant: 'thumbnail_v1',
    thumbnailKind: 'illustration',
    viewportGroup: 'mobile',
    clickedAt: 1_000_000,
  };
  const raw = serializeBlogClickSource(source);

  assert.deepEqual(
    parseAndMatchBlogClickSource(
      raw,
      'investment/land-transaction-permit-guide',
      1_000_000 + BLOG_CLICK_SOURCE_TTL_MS
    ),
    source
  );

  assert.equal(
    parseAndMatchBlogClickSource(
      raw,
      'investment/housing-tax-deduction-changes-2027',
      1_000_500
    ),
    null
  );
  assert.equal(
    parseAndMatchBlogClickSource(
      raw,
      'investment/land-transaction-permit-guide',
      1_000_000 + BLOG_CLICK_SOURCE_TTL_MS + 1
    ),
    null
  );
  assert.equal(
    parseAndMatchBlogClickSource(
      raw,
      'investment/land-transaction-permit-guide',
      999_999
    ),
    null
  );
  assert.equal(
    parseAndMatchBlogClickSource(
      'not-json',
      'investment/land-transaction-permit-guide',
      1_000_500
    ),
    null
  );
  assert.equal(
    parseAndMatchBlogClickSource(
      null,
      'investment/land-transaction-permit-guide',
      1_000_500
    ),
    null
  );
});

test('hasReachedReadDepth evaluates 25% article visibility and full short articles', () => {
  assert.equal(
    hasReachedReadDepth({
      articleTop: 0,
      articleHeight: 0,
      viewportHeight: 800,
    }),
    false
  );
  // 200px of 1000px visible = 20%
  assert.equal(
    hasReachedReadDepth({
      articleTop: 600,
      articleHeight: 1000,
      viewportHeight: 800,
    }),
    false
  );
  // 250px of 1000px visible = 25%
  assert.equal(
    hasReachedReadDepth({
      articleTop: 550,
      articleHeight: 1000,
      viewportHeight: 800,
    }),
    true
  );
  // Short article completely inside viewport
  assert.equal(
    hasReachedReadDepth({
      articleTop: 100,
      articleHeight: 400,
      viewportHeight: 800,
    }),
    true
  );
});

test('analytics threshold constants match the plan', () => {
  assert.equal(BLOG_CLICK_SOURCE_STORAGE_KEY, 'zento:blog-click-source');
  assert.equal(BLOG_CARD_VIEW_DWELL_MS, 1000);
  assert.equal(BLOG_READ_VISIBLE_MS, 15_000);
  assert.equal(BLOG_READ_SCROLL_RATIO, 0.25);
});
