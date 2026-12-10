import assert from 'node:assert/strict';
import test from 'node:test';

import {
  HOME_FALLBACK_GUIDES,
  selectByIds,
  selectHomeGuides,
} from './home-content.ts';

const post = (categorySlug, slug, date) => ({
  categorySlug,
  slug,
  date,
  title: `${slug} 제목`,
  excerpt: `${slug} 요약`,
});

test('home_guides_keep_only_curated_housing_posts_newest_first_within_limit', () => {
  const posts = [
    post('parenting', 'baby-fever', '2026-12-01'),
    post('investment', 'old-housing', '2026-01-01'),
    post('investment', 'new-housing', '2026-08-03'),
    post('investment', 'mid-housing', '2026-04-03'),
  ];

  assert.deepEqual(
    selectHomeGuides(
      posts,
      [
        'investment/old-housing',
        'investment/new-housing',
        'investment/mid-housing',
      ],
      2
    ),
    [
      {
        href: '/blog/investment/new-housing',
        title: 'new-housing 제목',
        description: 'new-housing 요약',
      },
      {
        href: '/blog/investment/mid-housing',
        title: 'mid-housing 제목',
        description: 'mid-housing 요약',
      },
    ]
  );
});

test('home_guides_fall_back_to_area_and_moving_guides_when_no_housing_post_exists', () => {
  const posts = [post('parenting', 'baby-fever', '2026-12-01')];

  assert.deepEqual(selectHomeGuides(posts, ['investment/missing']), [
    ...HOME_FALLBACK_GUIDES,
  ]);
});

test('featured_tools_follow_requested_order_and_skip_unregistered_ids', () => {
  const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

  assert.deepEqual(selectByIds(items, ['c', 'missing', 'a']), [
    { id: 'c' },
    { id: 'a' },
  ]);
});
