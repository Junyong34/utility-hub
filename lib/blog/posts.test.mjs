import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import matter from 'gray-matter';

test('places category is labeled for parenting place guides', async () => {
  const { getCategoryName } = await import('./posts.ts');

  assert.equal(getCategoryName('places'), '아이와 갈 곳');
});

test('parenting category is labeled for parenting life guides', async () => {
  const { getCategoryName } = await import('./posts.ts');

  assert.equal(getCategoryName('parenting'), '육아');
});

test('rainy day hub exposes place metadata through the blog loader', async () => {
  const { getPostBySlug, getAllPosts } = await import('./posts.ts');

  const post = getPostBySlug('capital-area-rainy-day-indoor-places', 'places');

  assert.ok(post);
  assert.deepEqual(post.regions, [
    'seoul',
    'gyeonggi-south',
    'gyeonggi-north',
    'incheon',
  ]);
  assert.deepEqual(post.ageBands, ['1-3y', '3-6y']);
  assert.equal(post.indoorOutdoor, 'indoor');
  assert.equal(post.placeIds.length >= 8, true);
  assert.equal(post.placeIds.includes('national-children-museum'), true);

  const summary = getAllPosts().find(
    item =>
      item.categorySlug === 'places' &&
      item.slug === 'capital-area-rainy-day-indoor-places'
  );

  assert.ok(summary);
  assert.equal(summary.placeIds.includes('national-children-museum'), true);
  assert.deepEqual(summary.regions, [
    'seoul',
    'gyeonggi-south',
    'gyeonggi-north',
    'incheon',
  ]);
  assert.deepEqual(summary.ageBands, ['1-3y', '3-6y']);
  assert.equal(summary.indoorOutdoor, 'indoor');
});

test('parking guide exposes the published and updated dates from its frontmatter', async () => {
  const { getPostBySlug, getAllPosts } = await import('./posts.ts');

  const { data } = matter(
    readFileSync(
      'content/posts/parking/national-children-museum-parking.md',
      'utf8'
    )
  );
  assert.ok(data.updatedAt);

  const post = getPostBySlug('national-children-museum-parking', 'parking');

  assert.ok(post);
  assert.equal(post.date, data.date);
  assert.equal(post.updatedAt, data.updatedAt);

  const summary = getAllPosts().find(
    item => item.slug === 'national-children-museum-parking'
  );

  assert.ok(summary);
  assert.equal(summary.updatedAt, data.updatedAt);
});

test('blog loader exposes thumbnail while keeping ogImage intact', async () => {
  const { getPostBySlug, getAllPosts } = await import('./posts.ts');

  const post = getPostBySlug(
    'apartment-purchase-extra-costs-checklist',
    'investment'
  );
  const summary = getAllPosts().find(
    item => item.slug === 'apartment-purchase-extra-costs-checklist'
  );

  assert.ok(post);
  assert.ok(summary);
  assert.equal(
    post.ogImage,
    '/images/blog/apartment-purchase-extra-costs-checklist/extra-costs-breakdown-chart.webp'
  );
  assert.equal(summary.ogImage, post.ogImage);
  assert.equal(post.thumbnail, summary.thumbnail);
  assert.equal(
    post.thumbnail,
    '/images/blog/apartment-purchase-extra-costs-checklist/thumbnail-v1.webp'
  );
});
