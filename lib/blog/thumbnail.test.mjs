import assert from 'node:assert/strict';
import test from 'node:test';

import { resolveBlogPostOgImage } from '../seo/og-policy.ts';
import {
  BLOG_CARD_IMAGE_SIZES,
  BLOG_THUMBNAIL_HEIGHT,
  BLOG_THUMBNAIL_MAX_BYTES,
  BLOG_THUMBNAIL_WIDTH,
  advanceCardImageState,
  isValidBlogThumbnailPath,
  resolveBlogCardImage,
} from './thumbnail.ts';

test('uses thumbnail for list card while preserving manual and auto OG image', () => {
  const autoOgPost = {
    slug: 'housing-tax-deduction-changes-2027',
    categorySlug: 'investment',
    thumbnail:
      '/images/blog/housing-tax-deduction-changes-2027/thumbnail-v1.webp',
  };
  assert.deepEqual(resolveBlogCardImage(autoOgPost), {
    primarySrc:
      '/images/blog/housing-tax-deduction-changes-2027/thumbnail-v1.webp',
    fallbackSrc: '/api/og/blog/investment/housing-tax-deduction-changes-2027',
    isThumbnail: true,
    thumbnailKind: 'illustration',
  });
  assert.equal(
    resolveBlogPostOgImage(autoOgPost),
    '/api/og/blog/investment/housing-tax-deduction-changes-2027'
  );

  const manualOgPost = {
    slug: 'apartment-purchase-extra-costs-checklist',
    categorySlug: 'investment',
    thumbnail:
      '/images/blog/apartment-purchase-extra-costs-checklist/thumbnail-v1.webp',
    ogImage:
      '/images/blog/apartment-purchase-extra-costs-checklist/extra-costs-breakdown-chart.webp',
  };
  assert.deepEqual(resolveBlogCardImage(manualOgPost), {
    primarySrc:
      '/images/blog/apartment-purchase-extra-costs-checklist/thumbnail-v1.webp',
    fallbackSrc:
      '/images/blog/apartment-purchase-extra-costs-checklist/extra-costs-breakdown-chart.webp',
    isThumbnail: true,
    thumbnailKind: 'illustration',
  });
  assert.equal(
    resolveBlogPostOgImage(manualOgPost),
    '/images/blog/apartment-purchase-extra-costs-checklist/extra-costs-breakdown-chart.webp'
  );
});

test('falls back to OG image when thumbnail is omitted or disabled', () => {
  assert.deepEqual(
    resolveBlogCardImage({
      slug: 'sample-auto',
      categorySlug: 'parking',
      thumbnail: '   ',
    }),
    {
      primarySrc: '/api/og/blog/parking/sample-auto',
      fallbackSrc: null,
      isThumbnail: false,
      thumbnailKind: 'og_auto',
    }
  );

  assert.deepEqual(
    resolveBlogCardImage(
      {
        slug: 'sample-manual',
        categorySlug: 'investment',
        thumbnail: '/images/blog/sample-manual/thumbnail-v1.webp',
        ogImage: '/images/blog/sample-manual/chart.webp',
      },
      { useThumbnail: false }
    ),
    {
      primarySrc: '/images/blog/sample-manual/chart.webp',
      fallbackSrc: null,
      isThumbnail: false,
      thumbnailKind: 'og_manual',
    }
  );
});

test('advanceCardImageState falls back at most once and then stays failed', () => {
  assert.equal(advanceCardImageState('primary', true), 'fallback');
  assert.equal(advanceCardImageState('primary', false), 'failed');
  assert.equal(advanceCardImageState('fallback', true), 'failed');
  assert.equal(advanceCardImageState('fallback', false), 'failed');
  assert.equal(advanceCardImageState('failed', true), 'failed');
});

test('isValidBlogThumbnailPath enforces slug folder and versioned webp path', () => {
  assert.equal(
    isValidBlogThumbnailPath(
      '/images/blog/my-post-2027/thumbnail-v1.webp',
      'my-post-2027'
    ),
    true
  );
  assert.equal(
    isValidBlogThumbnailPath(
      '/images/blog/my-post-2027/thumbnail-v12.webp',
      'my-post-2027'
    ),
    true
  );

  const invalidPaths = [
    '/images/blog/other-post/thumbnail-v1.webp',
    '/images/blog/my-post-2027/thumbnail-v0.webp',
    '/images/blog/my-post-2027/thumbnail-v1.png',
    '/images/blog/my-post-2027/thumbnail.webp',
    'https://example.com/images/blog/my-post-2027/thumbnail-v1.webp',
    '/images/blog/../my-post-2027/thumbnail-v1.webp',
    '/images/blog/my-post-2027/thumbnail-v1.webp?v=1',
  ];
  for (const invalid of invalidPaths) {
    assert.equal(
      isValidBlogThumbnailPath(invalid, 'my-post-2027'),
      false,
      invalid
    );
  }
});

test('thumbnail spec constants match the plan', () => {
  assert.equal(BLOG_THUMBNAIL_WIDTH, 1200);
  assert.equal(BLOG_THUMBNAIL_HEIGHT, 750);
  assert.equal(BLOG_THUMBNAIL_MAX_BYTES, 150 * 1024);
  assert.ok(BLOG_CARD_IMAGE_SIZES.includes('(min-width: 1120px) 308px'));
});
