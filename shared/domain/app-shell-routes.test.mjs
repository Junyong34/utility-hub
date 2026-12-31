import assert from 'node:assert/strict';
import test from 'node:test';

import {
  findActiveNavHref,
  hasInlineSiteControls,
  hasOwnMobileHeader,
  hasOwnTabBar,
  isNavRouteActive,
} from './app-shell-routes.ts';

test('planner_routes_hide_site_bottom_nav_when_path_is_planner_or_child', () => {
  assert.equal(hasOwnTabBar('/tools/move-in-planner'), true);
  assert.equal(hasOwnTabBar('/tools/move-in-planner/balance'), true);
});

test('other_routes_keep_site_bottom_nav_when_path_only_shares_prefix', () => {
  assert.equal(hasOwnTabBar('/tools/move-in-planner-old'), false);
  assert.equal(hasOwnTabBar('/tools/loan-calculator'), false);
  assert.equal(hasOwnTabBar(null), false);
});

test('site_mobile_header_is_replaced_only_when_path_is_planner_or_child', () => {
  assert.deepEqual(
    [
      '/tools/move-in-planner',
      '/tools/move-in-planner/print',
      '/tools/move-in-planner-old',
      '/moving',
      null,
    ].map(hasOwnMobileHeader),
    [true, true, false, false, false]
  );
});

test('site_controls_stay_in_page_flow_when_path_is_calculator_or_purchase_guide', () => {
  assert.deepEqual(
    [
      '/tools/dsr-calculator',
      '/home-buying/guide',
      '/home-buying/guide/',
      '/home-buying',
      '/home-buying/guide-old',
      '/tools',
      null,
    ].map(hasInlineSiteControls),
    [true, true, true, false, false, false, false]
  );
});

test('home_nav_item_is_active_only_when_path_is_exactly_root', () => {
  assert.deepEqual(
    ['/', '/blog', '/home-buying', '/tools/pyeong-calculator'].map(pathname =>
      isNavRouteActive(pathname, '/')
    ),
    [true, false, false, false]
  );
});

test('section_nav_item_is_active_when_path_is_section_or_child_but_not_prefix_sibling', () => {
  assert.deepEqual(
    ['/blog', '/blog/investment/some-post', '/blogger', '/', null].map(
      pathname => isNavRouteActive(pathname, '/blog')
    ),
    [true, true, false, false, false]
  );
});

test('only_the_most_specific_menu_item_is_active_when_menu_paths_are_nested', () => {
  const hrefs = ['/home-buying', '/home-buying/apartments', '/moving'];
  assert.deepEqual(
    [
      '/home-buying',
      '/home-buying/guide',
      '/home-buying/apartments',
      '/home-buying/apartments-old',
      '/moving',
      '/about',
      null,
    ].map(pathname => findActiveNavHref(pathname, hrefs)),
    [
      '/home-buying',
      '/home-buying',
      '/home-buying/apartments',
      '/home-buying',
      '/moving',
      null,
      null,
    ]
  );
});
