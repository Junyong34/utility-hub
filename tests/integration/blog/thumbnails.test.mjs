import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { getAllPosts } from '../../../lib/blog/posts.ts';
import {
  BLOG_THUMBNAIL_HEIGHT,
  BLOG_THUMBNAIL_MAX_BYTES,
  BLOG_THUMBNAIL_WIDTH,
  isValidBlogThumbnailPath,
  resolveBlogCardImage,
} from '../../../lib/blog/thumbnail.ts';
import { resolveBlogPostOgImage } from '../../../lib/seo/og-policy.ts';

const REPOSITORY_ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const PUBLIC_ROOT = path.join(REPOSITORY_ROOT, 'public');

function readWebpDimensions(filePath) {
  const buffer = readFileSync(filePath);
  assert.ok(buffer.length > 30, `${filePath} 파일 크기가 너무 작습니다.`);
  assert.equal(
    buffer.toString('ascii', 0, 4),
    'RIFF',
    `${filePath}는 WebP(RIFF) 파일이어야 합니다.`
  );
  assert.equal(
    buffer.toString('ascii', 8, 12),
    'WEBP',
    `${filePath}는 WebP 파일이어야 합니다.`
  );

  const chunk = buffer.toString('ascii', 12, 16);
  if (chunk === 'VP8X') {
    return {
      width: 1 + (buffer[24] | (buffer[25] << 8) | (buffer[26] << 16)),
      height: 1 + (buffer[27] | (buffer[28] << 8) | (buffer[29] << 16)),
    };
  }
  if (chunk === 'VP8 ') {
    return {
      width: buffer.readUInt16LE(26) & 0x3fff,
      height: buffer.readUInt16LE(28) & 0x3fff,
    };
  }
  if (chunk === 'VP8L') {
    const bits = buffer.readUInt32LE(21);
    return {
      width: (bits & 0x3fff) + 1,
      height: ((bits >> 14) & 0x3fff) + 1,
    };
  }

  throw new Error(`${filePath}의 WebP 헤더를 판독할 수 없습니다.`);
}

test('등록된 모든 공개 블로그 썸네일은 경로·실재·1200x750 WebP·150KB 이하·비중복 규격을 지킨다', () => {
  const posts = getAllPosts();
  const seenPaths = new Map();

  for (const post of posts) {
    if (!post.thumbnail) continue;

    assert.equal(
      isValidBlogThumbnailPath(post.thumbnail, post.slug),
      true,
      `${post.categorySlug}/${post.slug} thumbnail 경로 형식이 올바르지 않습니다: ${post.thumbnail}`
    );

    const existingOwner = seenPaths.get(post.thumbnail);
    assert.equal(
      existingOwner,
      undefined,
      `중복 thumbnail 경로가 있습니다: ${post.thumbnail} (${existingOwner}, ${post.slug})`
    );
    seenPaths.set(post.thumbnail, post.slug);

    const diskPath = path.join(PUBLIC_ROOT, post.thumbnail.slice(1));
    assert.ok(
      existsSync(diskPath),
      `thumbnail 파일이 존재하지 않습니다: ${post.thumbnail}`
    );

    const stats = statSync(diskPath);
    assert.ok(
      stats.size > 0 && stats.size <= BLOG_THUMBNAIL_MAX_BYTES,
      `${post.thumbnail} 크기는 1B~${BLOG_THUMBNAIL_MAX_BYTES}B여야 합니다 (현재 ${stats.size}B)`
    );

    assert.deepEqual(
      readWebpDimensions(diskPath),
      { width: BLOG_THUMBNAIL_WIDTH, height: BLOG_THUMBNAIL_HEIGHT },
      `${post.thumbnail} 해상도는 ${BLOG_THUMBNAIL_WIDTH}x${BLOG_THUMBNAIL_HEIGHT}이어야 합니다.`
    );
  }
});

test('첫 페이지 상위 10편은 목록 썸네일이 등록돼 있고 공유 OG 정책과 분리되며 미전환 글은 기존 OG로 폴백된다', () => {
  const posts = getAllPosts();
  const convertedBatch = posts.slice(0, 10);
  const unmigratedPost = posts.find(
    (post, index) => index >= 10 && !post.thumbnail
  );

  assert.equal(convertedBatch.length, 10);
  for (const post of convertedBatch) {
    assert.ok(
      post.thumbnail,
      `상위 10편 글에 thumbnail이 없습니다: ${post.categorySlug}/${post.slug}`
    );
    const card = resolveBlogCardImage(post);
    assert.equal(card.isThumbnail, true);
    assert.equal(card.thumbnailKind, 'illustration');
    assert.equal(card.primarySrc, post.thumbnail);
    assert.equal(card.fallbackSrc, resolveBlogPostOgImage(post));
  }

  for (const slug of [
    'apartment-purchase-extra-costs-checklist',
    'national-housing-bond-cost-guide',
  ]) {
    const manualPost = posts.find(post => post.slug === slug);
    assert.ok(manualPost?.ogImage, `${slug} 수동 ogImage가 유지되어야 합니다.`);
    assert.equal(resolveBlogPostOgImage(manualPost), manualPost.ogImage);
    assert.equal(
      resolveBlogCardImage(manualPost).primarySrc,
      manualPost.thumbnail
    );
  }

  const autoPost = posts.find(
    post => post.slug === 'housing-tax-deduction-changes-2027'
  );
  assert.ok(autoPost);
  assert.equal(autoPost.ogImage, undefined);
  assert.equal(
    resolveBlogPostOgImage(autoPost),
    '/api/og/blog/investment/housing-tax-deduction-changes-2027'
  );

  assert.ok(unmigratedPost, '미전환 글 샘플이 있어야 합니다.');
  const fallbackCard = resolveBlogCardImage(unmigratedPost);
  assert.equal(fallbackCard.isThumbnail, false);
  assert.equal(fallbackCard.fallbackSrc, null);
  assert.equal(fallbackCard.primarySrc, resolveBlogPostOgImage(unmigratedPost));
});
