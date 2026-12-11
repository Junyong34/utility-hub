import assert from 'node:assert/strict';
import test from 'node:test';

import {
  FIRST_HOME_STEPS,
  HOME_FALLBACK_GUIDES,
  selectByIds,
  selectHomeGuides,
  selectHomeStageOptions,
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

test('home_stage_options_reuse_first_home_steps_and_expose_three_stage_labels', () => {
  const posts = [
    post(
      'investment',
      'apartment-purchase-extra-costs-checklist',
      '2026-05-01'
    ),
    post('investment', 'loan-calculator-total-interest-guide', '2026-06-01'),
  ];

  const stages = selectHomeStageOptions(posts, {
    hasMortgageLimitCalculator: true,
  });

  assert.deepEqual(
    stages.map(stage => ({ id: stage.id, stageLabel: stage.stageLabel })),
    [
      { id: FIRST_HOME_STEPS[0].id, stageLabel: '집 보는 중' },
      { id: FIRST_HOME_STEPS[1].id, stageLabel: '계약했어요' },
      { id: FIRST_HOME_STEPS[2].id, stageLabel: '이사 앞둠' },
    ]
  );

  assert.ok(
    stages[0].links.some(
      link => link.href === '/tools/mortgage-limit-calculator'
    )
  );
  assert.equal(
    stages[0].guides[0].href,
    '/blog/investment/apartment-purchase-extra-costs-checklist'
  );
  assert.equal(
    stages[1].guides[0].href,
    '/blog/investment/loan-calculator-total-interest-guide'
  );
  assert.ok(stages[2].guides.length > 0);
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
      id: 'closing-moving',
      section: 'real-estate',
      name: '잔금·이사',
      description: '잔금 이사 설명',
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
      { id: 'closing-moving', hubHref: '/moving', toolIds: ['g'] },
    ]
  );
});
