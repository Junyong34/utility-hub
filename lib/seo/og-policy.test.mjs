import test from 'node:test';
import assert from 'node:assert/strict';

import {
  resolveBlogPostOgImage,
  resolveToolMetadataOgImage,
} from './og-policy.ts';
import {
  BLOG_CATEGORY_THEME_MAP,
  DEFAULT_THEME_PRESET,
  OG_THEME_PRESETS,
  TOOL_CATEGORY_THEME_MAP,
  resolveBlogCategoryPresetName,
  resolveThemePreset,
} from './og-theme.ts';

test('blog OG 이미지는 정적 값이 있으면 그 값을 우선 사용한다', () => {
  assert.equal(
    resolveBlogPostOgImage({
      slug: 'sample-post',
      categorySlug: 'development',
      ogImage: '/og-images/blog-og-image.webp',
    }),
    '/og-images/blog-og-image.webp'
  );
});

test('blog OG 이미지는 정적 값이 없으면 자동생성 route를 사용한다', () => {
  assert.equal(
    resolveBlogPostOgImage({
      slug: 'sample-post',
      categorySlug: 'development',
    }),
    '/api/og/blog/development/sample-post'
  );
});

test('tool OG 이미지는 정적 값이 있으면 그 값을 우선 사용한다', () => {
  assert.equal(
    resolveToolMetadataOgImage(
      'loan-calculator',
      '/og-images/tools-og-image.webp'
    ),
    '/og-images/tools-og-image.webp'
  );
});

test('tool OG 이미지는 정적 값이 없으면 자동생성 route를 사용한다', () => {
  assert.equal(
    resolveToolMetadataOgImage('dsr-calculator'),
    '/api/og/tools/dsr-calculator'
  );
});

test('BLOG_CATEGORY_THEME_MAP은 8개 블로그 카테고리를 유효한 테마 프리셋에 매핑한다', () => {
  const expectedCategories = [
    'ai-image-creator',
    'benefits',
    'consumer',
    'investment',
    'lotto',
    'parenting',
    'parking',
    'places',
  ];

  assert.deepEqual(
    Object.keys(BLOG_CATEGORY_THEME_MAP).sort(),
    expectedCategories
  );

  for (const category of expectedCategories) {
    const presetName = resolveBlogCategoryPresetName(category);
    assert.ok(
      Object.hasOwn(OG_THEME_PRESETS, presetName),
      `${category} 프리셋(${presetName})이 OG_THEME_PRESETS에 존재해야 합니다.`
    );
    const preset = resolveThemePreset(presetName);
    assert.equal(preset.bg, OG_THEME_PRESETS[presetName].bg);
  }

  assert.equal(
    resolveBlogCategoryPresetName('unknown-category'),
    DEFAULT_THEME_PRESET
  );
});

test('TOOL_CATEGORY_THEME_MAP은 5개 도구 카테고리를 유효한 테마 프리셋에 매핑한다', () => {
  const expectedToolCategories = [
    'calculator',
    'converter',
    'generator',
    'other',
    'utility',
  ];

  assert.deepEqual(
    Object.keys(TOOL_CATEGORY_THEME_MAP).sort(),
    expectedToolCategories
  );

  for (const category of expectedToolCategories) {
    const presetName = TOOL_CATEGORY_THEME_MAP[category];
    assert.ok(
      Object.hasOwn(OG_THEME_PRESETS, presetName),
      `${category} 도구 프리셋(${presetName})이 OG_THEME_PRESETS에 존재해야 합니다.`
    );
    const preset = resolveThemePreset(presetName);
    assert.equal(preset.accent, OG_THEME_PRESETS[presetName].accent);
  }
});
