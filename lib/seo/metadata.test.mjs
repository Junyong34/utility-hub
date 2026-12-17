import test from 'node:test';
import assert from 'node:assert/strict';

import { BRAND_ASSET_VERSION } from '../../config/brand.ts';
import { SITE_CONFIG } from '../../config/site.ts';
import { generateMetadata, resolveOgImageUrl } from './metadata.ts';

test('resolveOgImageUrl은 정적 /og-images/ 경로에만 버전 쿼리를 붙인다', () => {
  const expectedVersionQuery = `?v=${BRAND_ASSET_VERSION}`;

  assert.equal(
    resolveOgImageUrl('/og-images/home-og-image.webp'),
    `${SITE_CONFIG.url}/og-images/home-og-image.webp${expectedVersionQuery}`
  );
  assert.equal(
    resolveOgImageUrl('/og-images/home-og-image.webp?v=custom'),
    `${SITE_CONFIG.url}/og-images/home-og-image.webp?v=custom`
  );
  assert.equal(
    resolveOgImageUrl('/api/og/tools/loan-calculator'),
    `${SITE_CONFIG.url}/api/og/tools/loan-calculator`
  );
  assert.equal(
    resolveOgImageUrl('https://cdn.example.com/custom-og.webp'),
    'https://cdn.example.com/custom-og.webp'
  );
});

test('generateMetadata는 정적 OG 이미지 URL에 버전 쿼리를 포함해 OpenGraph와 Twitter에 반영한다', () => {
  const expectedHomeOg = `${SITE_CONFIG.url}/og-images/home-og-image.webp?v=${BRAND_ASSET_VERSION}`;

  const defaultMetadata = generateMetadata({
    title: 'Zento 홈',
    description: '설명',
    canonical: SITE_CONFIG.url,
  });

  assert.deepEqual(defaultMetadata.openGraph?.images, [
    {
      url: expectedHomeOg,
      width: 1200,
      height: 630,
      alt: 'Zento 홈',
    },
  ]);
  assert.deepEqual(defaultMetadata.twitter?.images, [expectedHomeOg]);

  const dynamicOgMetadata = generateMetadata({
    title: '대출 계산기',
    description: '설명',
    canonical: `${SITE_CONFIG.url}/tools/loan-calculator`,
    ogImage: '/api/og/tools/loan-calculator',
  });

  assert.deepEqual(dynamicOgMetadata.openGraph?.images, [
    {
      url: `${SITE_CONFIG.url}/api/og/tools/loan-calculator`,
      width: 1200,
      height: 630,
      alt: '대출 계산기',
    },
  ]);
  assert.deepEqual(dynamicOgMetadata.twitter?.images, [
    `${SITE_CONFIG.url}/api/og/tools/loan-calculator`,
  ]);
});
