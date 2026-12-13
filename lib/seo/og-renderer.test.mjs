import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { getAllPosts } from '../blog/posts.ts';
import { TOOL_MANIFESTS } from '../../modules/tools/catalog/domain/catalog.ts';
import {
  BLOG_CATEGORY_THEME_MAP,
  OG_COLORS,
  OG_THEME_PRESETS,
  TOOL_CATEGORY_THEME_MAP,
} from './og-theme.ts';
import { SECTION_OG_IMAGES } from './site-section-seo.ts';

const REPOSITORY_ROOT = fileURLToPath(new URL('../..', import.meta.url));
const PUBLIC_ROOT = path.join(REPOSITORY_ROOT, 'public');

const FORBIDDEN_COLORS = new Set([
  '#FFFFFF',
  '#000000',
  '#0F172A',
  '#3B82F6',
  '#38BDF8',
  '#2F9E7E',
  '#2F7D62',
  '#1D6F8F',
]);

function listFiles(directory) {
  if (!existsSync(directory)) {
    return [];
  }

  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const entryPath = path.join(directory, entry.name);
    return entry.isDirectory() ? listFiles(entryPath) : [entryPath];
  });
}

function readImageDimensions(filePath) {
  const buffer = readFileSync(filePath);
  assert.ok(buffer.length > 30, `${filePath} 파일 크기가 너무 작습니다.`);

  // PNG
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return {
      format: 'png',
      width: buffer.readUInt32BE(16),
      height: buffer.readUInt32BE(20),
    };
  }

  // WebP
  const riff = buffer.toString('ascii', 0, 4);
  const webp = buffer.toString('ascii', 8, 12);
  if (riff === 'RIFF' && webp === 'WEBP') {
    const chunk = buffer.toString('ascii', 12, 16);

    if (chunk === 'VP8X') {
      const width = 1 + (buffer[24] | (buffer[25] << 8) | (buffer[26] << 16));
      const height = 1 + (buffer[27] | (buffer[28] << 8) | (buffer[29] << 16));
      return { format: 'webp', width, height };
    }

    if (chunk === 'VP8 ') {
      return {
        format: 'webp',
        width: buffer.readUInt16LE(26) & 0x3fff,
        height: buffer.readUInt16LE(28) & 0x3fff,
      };
    }

    if (chunk === 'VP8L') {
      const bits = buffer.readUInt32LE(21);
      return {
        format: 'webp',
        width: (bits & 0x3fff) + 1,
        height: ((bits >> 14) & 0x3fff) + 1,
      };
    }
  }

  throw new Error(`${filePath}의 이미지 헤더(PNG/WebP)를 판독할 수 없습니다.`);
}

function assertPublicImageExists(publicRelativeUrl, options = {}) {
  assert.ok(
    publicRelativeUrl.startsWith('/og-images/'),
    `정적 OG 경로는 /og-images/로 시작해야 합니다: ${publicRelativeUrl}`
  );

  const diskPath = path.join(PUBLIC_ROOT, publicRelativeUrl.slice(1));
  assert.ok(
    existsSync(diskPath),
    `참조된 OG 이미지가 public/에 존재하지 않습니다: ${publicRelativeUrl} (${diskPath})`
  );

  const stats = statSync(diskPath);
  assert.ok(
    stats.size > 0,
    `OG 이미지 파일이 비어 있습니다: ${publicRelativeUrl}`
  );

  const { width, height } = readImageDimensions(diskPath);
  assert.ok(
    width > 0 && height > 0,
    `OG 이미지 크기가 유효하지 않습니다: ${publicRelativeUrl}`
  );

  if (options.requireOgSize) {
    assert.deepEqual(
      { width, height },
      { width: 1200, height: 630 },
      `${publicRelativeUrl} 해상도는 1200x630이어야 합니다.`
    );
  }
}

test('og-theme 토큰과 프리셋은 DESIGN.md Warm Editorial 팔레트만 사용한다', () => {
  const paletteValues = Object.values(OG_COLORS).map(color =>
    color.toUpperCase()
  );
  const paletteSet = new Set(paletteValues);

  for (const hex of paletteValues) {
    assert.match(hex, /^#[0-9A-F]{6}$/);
    assert.ok(
      !FORBIDDEN_COLORS.has(hex),
      `OG_COLORS에 금지된 색상이 포함되어 있습니다: ${hex}`
    );
  }

  assert.equal(Object.keys(BLOG_CATEGORY_THEME_MAP).length, 8);
  assert.equal(Object.keys(TOOL_CATEGORY_THEME_MAP).length, 5);

  for (const [presetName, preset] of Object.entries(OG_THEME_PRESETS)) {
    const presetColors = [
      preset.bg,
      preset.accent,
      preset.labelBg,
      preset.labelText,
      preset.titleColor,
      preset.descColor,
      preset.footerColor,
      preset.footerDotColor,
      preset.barColor,
    ];

    for (const color of presetColors) {
      const normalized = color.toUpperCase();
      assert.ok(
        !FORBIDDEN_COLORS.has(normalized),
        `${presetName} 프리셋에 금지된 색상이 있습니다: ${color}`
      );
      assert.ok(
        paletteSet.has(normalized),
        `${presetName} 프리셋 색상(${color})이 OG_COLORS에 정의되어 있지 않습니다.`
      );
    }
  }
});

test('모든 정적 섹션·도구·포스트·앱 라우트 OG 이미지 참조는 실제 파일로 존재한다', () => {
  for (const sectionPath of Object.values(SECTION_OG_IMAGES)) {
    assertPublicImageExists(sectionPath, { requireOgSize: true });
  }

  for (const tool of TOOL_MANIFESTS) {
    assert.ok(
      !tool.ogImage?.startsWith('/og-images/post/'),
      `도구 ${tool.id}에 레거시 정적 OG 경로가 남아 있습니다: ${tool.ogImage}`
    );
    if (tool.ogImage?.startsWith('/og-images/')) {
      assertPublicImageExists(tool.ogImage, { requireOgSize: true });
    }
  }

  for (const post of getAllPosts()) {
    assert.ok(
      !post.ogImage?.startsWith('/og-images/post/'),
      `포스트 ${post.categorySlug}/${post.slug}에 레거시 정적 OG 경로가 남아 있습니다: ${post.ogImage}`
    );
    if (post.ogImage?.startsWith('/og-images/')) {
      assertPublicImageExists(post.ogImage, { requireOgSize: true });
    }
  }

  const appRouteFiles = listFiles(path.join(REPOSITORY_ROOT, 'app')).filter(
    filePath =>
      path.basename(filePath) === 'page.tsx' ||
      path.basename(filePath) === 'layout.tsx'
  );

  for (const routeFile of appRouteFiles) {
    const source = readFileSync(routeFile, 'utf8');
    const matches = [...source.matchAll(/['"`](\/og-images\/[^'"`\s]+)['"`]/g)];
    for (const [, ogPath] of matches) {
      assertPublicImageExists(ogPath);
    }
  }
});

test('레거시 OG·마스코트 파일과 런타임 참조가 제거되었다', () => {
  const removedPaths = [
    'public/og-images/main-og-image.webp',
    'public/og-images/places-og-image.webp',
    'public/og-images/post',
    'public/images/mascot',
    'public/images/mascot/mascot_dinosaur.png',
    'public/images/mascot/mascot_dinosaur.jpg',
  ];

  for (const relativePath of removedPaths) {
    assert.equal(
      existsSync(path.join(REPOSITORY_ROOT, relativePath)),
      false,
      `레거시 파일 또는 디렉토리가 여전히 존재합니다: ${relativePath}`
    );
  }

  const runtimeDirectories = [
    'app',
    'lib',
    'components',
    'modules',
    'config',
    'scripts',
    'content/posts',
  ];
  const legacyPattern =
    /mascot_dinosaur|places-og-image|main-og-image|loadMascotDataUri|\/og-images\/post\//;

  for (const directory of runtimeDirectories) {
    const files = listFiles(path.join(REPOSITORY_ROOT, directory)).filter(
      filePath => !/\.(test|spec)\.[cm]?[jt]sx?$/.test(filePath)
    );

    for (const filePath of files) {
      const source = readFileSync(filePath, 'utf8');
      assert.doesNotMatch(
        source,
        legacyPattern,
        `런타임 파일에 레거시 OG/마스코트 참조가 남아 있습니다: ${path.relative(REPOSITORY_ROOT, filePath)}`
      );
    }
  }

  for (const rendererFile of [
    'lib/seo/og-renderer.tsx',
    'lib/seo/og-layouts.tsx',
  ]) {
    const source = readFileSync(
      path.join(REPOSITORY_ROOT, rendererFile),
      'utf8'
    );
    for (const forbiddenColor of ['#ffffff', '#0f172a', '#38bdf8']) {
      assert.equal(
        source.toLowerCase().includes(forbiddenColor),
        false,
        `${rendererFile}에 금지된 레거시 색상(${forbiddenColor})이 남아 있습니다.`
      );
    }
  }
});
