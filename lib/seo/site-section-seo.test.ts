import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createBlogIndexMetadataInput,
  createBenefitsMetadataInput,
  createHomeMetadataInput,
  createToolsMainMetadataInput,
} from './site-section-seo.ts';

test('createBenefitsMetadataInput은 benefits  canonical과 제목을 반환한다', () => {
  const result = createBenefitsMetadataInput('https://www.zento.kr');

  assert.equal(result.title, '육아 혜택·지원금');
  assert.equal(result.canonical, 'https://www.zento.kr/benefits');
});

test('주요 네비게이션 페이지는 서로 다른 정적 OG 이미지를 반환한다', () => {
  const baseUrl = 'https://www.zento.kr';
  const metadataByPath = {
    '/': createHomeMetadataInput(baseUrl),
    '/tools': createToolsMainMetadataInput(baseUrl),
    '/benefits': createBenefitsMetadataInput(baseUrl),
    '/blog': createBlogIndexMetadataInput(baseUrl),
  };

  const ogImagesByPath = Object.fromEntries(
    Object.entries(metadataByPath).map(([path, metadata]) => [
      path,
      metadata.ogImage,
    ])
  );

  assert.equal(
    new Set(Object.values(metadataByPath).map(metadata => metadata.ogImage))
      .size,
    4
  );
  assert.deepEqual(ogImagesByPath, {
    '/': '/og-images/home-og-image.webp',
    '/tools': '/og-images/tools-og-image.webp',
    '/benefits': '/og-images/benefits-og-image.webp',
    '/blog': '/og-images/blog-og-image.webp',
  });
});

test('createBlogIndexMetadataInput은 블로그 페이지네이션 canonical을 자기 URL로 반환한다', () => {
  const result = createBlogIndexMetadataInput('https://www.zento.kr', {
    page: '2',
  });

  assert.equal(result.title, '블로그 - 페이지 2');
  assert.equal(result.canonical, 'https://www.zento.kr/blog?page=2');
});
