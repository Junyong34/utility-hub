import assert from 'node:assert/strict';
import test from 'node:test';

import { createArticleSchema, createWebPageSchema } from './structured-data.ts';
import { SITE_CONFIG } from './metadata.ts';

test('createArticleSchema_uses_Organization_with_about_url_for_editorial_and_team_authors', () => {
  for (const author of ['Zento 편집실', '관리자', '투자분석']) {
    const schema = createArticleSchema({
      title: '테스트 글',
      description: '설명',
      url: `${SITE_CONFIG.url}/blog/investment/test`,
      datePublished: '2026-12-22',
      author,
    });

    assert.deepEqual(schema.author, {
      '@type': 'Organization',
      name: author,
      url: `${SITE_CONFIG.url}/about`,
    });
  }
});

test('createArticleSchema_preserves_Person_for_named_individual_authors', () => {
  const schema = createArticleSchema({
    title: '개인 필자 글',
    description: '설명',
    url: `${SITE_CONFIG.url}/blog/investment/test`,
    datePublished: '2026-12-22',
    author: '홍길동',
    authorUrl: `${SITE_CONFIG.url}/about`,
  });

  assert.deepEqual(schema.author, {
    '@type': 'Person',
    name: '홍길동',
    url: `${SITE_CONFIG.url}/about`,
  });
});

test('createWebPageSchema_links_isPartOf_to_canonical_website_id', () => {
  const schema = createWebPageSchema({
    name: '매매 준비',
    path: '/home-buying',
  });

  assert.equal(schema.isPartOf?.['@id'], `${SITE_CONFIG.url}/#website`);
});
