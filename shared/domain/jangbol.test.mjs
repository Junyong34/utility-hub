import assert from 'node:assert/strict';
import test from 'node:test';

import {
  JANGBOL_PATHS,
  buildJangbolUrl,
  getJangbolBlogCallout,
} from './jangbol.ts';

test('buildJangbolUrl_appends_default_zento_referral_utm_params', () => {
  const url = buildJangbolUrl({
    path: JANGBOL_PATHS.seasonalDownloads,
    campaign: 'seasonal_calendar_2027',
    content: 'lotto_main',
  });

  assert.equal(
    url,
    'https://jangbol.kr/seasonal/downloads?utm_source=zento&utm_medium=referral&utm_campaign=seasonal_calendar_2027&utm_content=lotto_main'
  );
});

test('buildJangbolUrl_preserves_existing_query_params_and_normalizes_leading_slash', () => {
  const url = buildJangbolUrl({
    path: 'search?q=%EC%82%BC%EA%B2%B9%EC%82%B4',
    campaign: 'price_lookup',
    content: 'custom_banner',
  });

  const parsed = new URL(url);
  assert.equal(parsed.origin, 'https://jangbol.kr');
  assert.equal(parsed.pathname, '/search');
  assert.equal(parsed.searchParams.get('q'), '삼겹살');
  assert.equal(parsed.searchParams.get('utm_source'), 'zento');
  assert.equal(parsed.searchParams.get('utm_medium'), 'referral');
  assert.equal(parsed.searchParams.get('utm_campaign'), 'price_lookup');
  assert.equal(parsed.searchParams.get('utm_content'), 'custom_banner');
});

test('getJangbolBlogCallout_returns_expected_variant_for_supported_categories', () => {
  assert.deepEqual(getJangbolBlogCallout('parenting'), {
    variant: 'parenting',
    utmContent: 'blog_parenting_card',
  });
  assert.deepEqual(getJangbolBlogCallout('benefits'), {
    variant: 'benefits',
    utmContent: 'blog_benefits_card',
  });
  assert.deepEqual(getJangbolBlogCallout('consumer'), {
    variant: 'consumer',
    utmContent: 'blog_consumer_card',
  });
  assert.deepEqual(getJangbolBlogCallout('lotto'), {
    variant: 'seasonal-calendar',
    utmContent: 'blog_lotto_card',
  });
  assert.equal(getJangbolBlogCallout('investment'), null);
  assert.equal(getJangbolBlogCallout('parking'), null);
});
