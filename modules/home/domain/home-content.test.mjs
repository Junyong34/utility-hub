import assert from 'node:assert/strict';
import test from 'node:test';

import {
  HOME_CURATED_GUIDE_KEYS,
  HOME_FALLBACK_GUIDES,
  HOME_MORE_TOOL_IDS,
  selectByIds,
  selectHomeGuides,
  selectStageRepresentativeToolGroups,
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

test('home_curated_guide_keys_attach_badge_labels_and_more_tool_ids_match_order', () => {
  assert.deepEqual(HOME_MORE_TOOL_IDS, [
    'pyeong-calculator',
    'subscription-score-calculator',
    'rent-conversion-calculator',
    'acquisition-tax-calculator',
  ]);
  const guides = selectHomeGuides(
    [
      post(
        'investment',
        'apartment-purchase-extra-costs-checklist',
        '2026-10-01'
      ),
      post('investment', 'loan-calculator-total-interest-guide', '2026-09-01'),
    ],
    HOME_CURATED_GUIDE_KEYS,
    2
  );
  assert.deepEqual(
    guides.map(item => ({ href: item.href, label: item.label })),
    [
      {
        href: '/blog/investment/apartment-purchase-extra-costs-checklist',
        label: '매매 비용',
      },
      {
        href: '/blog/investment/loan-calculator-total-interest-guide',
        label: '대출',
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

test('stage_representative_tool_groups_pick_real_estate_groups_only_with_max_two_tools', () => {
  const tool = id => ({
    id,
    name: id,
    description: `${id} 설명`,
    href: `/tools/${id}`,
    iconName: 'Calculator',
  });

  const groups = selectStageRepresentativeToolGroups([
    {
      id: 'purchase-costs',
      section: 'real-estate',
      name: '매매 비용',
      description: '매매 비용 설명',
      tools: [tool('a'), tool('b'), tool('c')],
    },
    {
      id: 'loans-rates',
      section: 'real-estate',
      name: '대출·금리',
      description: '대출 금리 설명',
      tools: [tool('d'), tool('e'), tool('f')],
    },
    {
      id: 'renting',
      section: 'real-estate',
      name: '전세·월세',
      description: '전세 월세 설명',
      tools: [tool('g')],
    },
    {
      id: 'living',
      section: 'living',
      name: '생활 도구',
      description: '생활 도구 설명',
      tools: [tool('h'), tool('i')],
    },
  ]);

  assert.deepEqual(
    groups.map(group => ({
      id: group.id,
      hubHref: group.hubHref,
      toolIds: group.tools.map(item => item.id),
    })),
    [
      { id: 'purchase-costs', hubHref: '/home-buying', toolIds: ['a', 'b'] },
      { id: 'loans-rates', hubHref: '/mortgage-rates', toolIds: ['d', 'e'] },
      { id: 'renting', hubHref: '/moving', toolIds: ['g'] },
    ]
  );
});
