import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveBlogFirstPageRedirect } from './redirect-first-page.ts';

test('resolveBlogFirstPageRedirect_strips_page_1_from_blog_and_category_lists', () => {
  assert.equal(
    resolveBlogFirstPageRedirect('/blog', new URLSearchParams('page=1')),
    '/blog'
  );
  assert.equal(
    resolveBlogFirstPageRedirect(
      '/blog/parking',
      new URLSearchParams('page=1')
    ),
    '/blog/parking'
  );
});

test('resolveBlogFirstPageRedirect_preserves_other_and_repeated_query_params', () => {
  assert.equal(
    resolveBlogFirstPageRedirect(
      '/blog',
      new URLSearchParams('utm_source=seo-test&page=1&tag=one&tag=two')
    ),
    '/blog?utm_source=seo-test&tag=one&tag=two'
  );
});

test('resolveBlogFirstPageRedirect_returns_null_for_non_first_invalid_duplicate_or_unknown_routes', () => {
  const cases = [
    ['/blog', ''],
    ['/blog', 'page=2'],
    ['/blog', 'page=01'],
    ['/blog', 'page=1x'],
    ['/blog', 'page=1&page=2'],
    ['/blog', 'page=1&page=1'],
    ['/blog/unknown-category', 'page=1'],
    ['/blog/parking/some-post', 'page=1'],
    ['/tools', 'page=1'],
  ];

  for (const [pathname, query] of cases) {
    assert.equal(
      resolveBlogFirstPageRedirect(pathname, new URLSearchParams(query)),
      null,
      `${pathname}?${query}`
    );
  }
});
