import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { getAllPosts } from '../../../lib/blog/posts.ts';
import {
  buildThumbnailPrompt,
  extractInteractionImageBytes,
  insertThumbnailFrontmatter,
  resolveConvertArgs,
  validateSceneManifest,
} from '../../../scripts/blog/thumbnail-pipeline.mjs';

const REPO_ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const SCENES_PATH = path.join(REPO_ROOT, 'scripts/blog/thumbnail-scenes.json');
const CLI_PATH = path.join(REPO_ROOT, 'scripts/blog/generate-thumbnails.mjs');

test('thumbnail-scenes.json은 공개 글 95편 전체를 중복·사실 충돌 없이 1:1로 덮는다', () => {
  const scenes = JSON.parse(readFileSync(SCENES_PATH, 'utf8'));
  const posts = getAllPosts();
  const errors = validateSceneManifest(scenes, posts);

  assert.deepEqual(errors, []);
  assert.equal(scenes.length, posts.length);

  const countsByGroup = scenes.reduce((acc, entry) => {
    acc[entry.priorityGroup] = (acc[entry.priorityGroup] || 0) + 1;
    return acc;
  }, {});
  assert.deepEqual(countsByGroup, {
    'done-top10': 10,
    'batch-1-top20': 10,
    'batch-2-non-parking': 30,
    'batch-3-parking-major': 20,
    'batch-4-parking-rest': 25,
  });
});

test('validateSceneManifest는 누락·중복·요금 미확인 표현을 잡아낸다', () => {
  const posts = [
    { slug: 'alpha', categorySlug: 'parking' },
    { slug: 'beta', categorySlug: 'parking' },
  ];
  const valid = [
    {
      slug: 'alpha',
      categorySlug: 'parking',
      priorityGroup: 'batch-1-top20',
      readerQuestion: '어떻게 진입하나?',
      primaryObject: 'car',
      secondaryObject: 'gate',
      scene: 'A sand car near an orange gate.',
      avoid: ['no fee or free badges'],
    },
    {
      slug: 'beta',
      categorySlug: 'parking',
      priorityGroup: 'batch-1-top20',
      readerQuestion: '어디로 문의하나?',
      primaryObject: 'telephone',
      secondaryObject: 'sedan',
      scene: 'An orange telephone beside a sedan with a coin slot.',
      avoid: ['no fee or free badges'],
    },
  ];
  const errors = validateSceneManifest(valid, posts);
  assert.ok(errors.some(err => err.includes('beta') && err.includes('요금')));
});

test('insertThumbnailFrontmatter는 ogImage와 본문을 바꾸지 않고 멱등적으로 반영한다', () => {
  const withOg = [
    '---',
    "title: '테스트'",
    "categorySlug: 'investment'",
    "ogImage: '/images/blog/test/chart.webp'",
    '---',
    '',
    '본문입니다.',
  ].join('\n');

  const first = insertThumbnailFrontmatter(
    withOg,
    '/images/blog/test/thumbnail-v1.webp'
  );
  assert.equal(
    first,
    [
      '---',
      "title: '테스트'",
      "categorySlug: 'investment'",
      "ogImage: '/images/blog/test/chart.webp'",
      "thumbnail: '/images/blog/test/thumbnail-v1.webp'",
      '---',
      '',
      '본문입니다.',
    ].join('\n')
  );
  assert.equal(
    insertThumbnailFrontmatter(first, '/images/blog/test/thumbnail-v1.webp'),
    first
  );
  assert.ok(
    insertThumbnailFrontmatter(
      first,
      '/images/blog/test/thumbnail-v2.webp'
    ).includes("thumbnail: '/images/blog/test/thumbnail-v2.webp'")
  );
});

test('buildThumbnailPrompt·extractInteractionImageBytes·resolveConvertArgs가 기대대로 동작한다', () => {
  const prompt = buildThumbnailPrompt({
    scene: 'A paper clock beside a doorway.',
    avoid: ['no numbers'],
  });
  assert.ok(prompt.includes('#fff8e7'));
  assert.ok(prompt.includes('A paper clock beside a doorway.'));
  assert.ok(prompt.includes('Extra exclusions: no numbers.'));

  const encoded = Buffer.from('fake-png-bytes').toString('base64');
  assert.deepEqual(
    extractInteractionImageBytes({
      output_image: { data: encoded, mime_type: 'image/png' },
    }),
    { bytes: Buffer.from('fake-png-bytes'), mimeType: 'image/png' }
  );
  assert.deepEqual(
    extractInteractionImageBytes({
      outputs: [{ type: 'image', data: encoded, mime_type: 'image/jpeg' }],
    }),
    { bytes: Buffer.from('fake-png-bytes'), mimeType: 'image/jpeg' }
  );

  const args32 = resolveConvertArgs({
    width: 1248,
    height: 832,
    srcPath: 'in.jpg',
    destPath: 'out.webp',
    quality: 82,
  });
  assert.ok(args32.includes('1200x750-37+0'));

  const args169 = resolveConvertArgs({
    width: 1344,
    height: 756,
    srcPath: 'in.jpg',
    destPath: 'out.webp',
    quality: 74,
  });
  assert.ok(args169.includes('1200x750^'));
  assert.ok(args169.includes('74'));
});

test('배치 CLI의 --status, --print-prompt, --dry-run 모드가 정상 실행된다', () => {
  const statusOut = execFileSync(
    process.execPath,
    ['--experimental-strip-types', CLI_PATH, '--status'],
    { cwd: REPO_ROOT, encoding: 'utf8' }
  );
  assert.match(statusOut, /전체 공개 글: 95편/);
  assert.match(statusOut, /done-top10: 10\/10/);
  assert.match(statusOut, /batch-1-top20: 0\/10/);

  const promptOut = execFileSync(
    process.execPath,
    [
      '--experimental-strip-types',
      CLI_PATH,
      '--print-prompt=baby-development-milestones-0-24m',
    ],
    { cwd: REPO_ROOT, encoding: 'utf8' }
  );
  assert.match(promptOut, /stepping blocks/i);
  assert.match(promptOut, /no ruler numbers/i);

  const dryRunOut = execFileSync(
    process.execPath,
    [
      '--experimental-strip-types',
      CLI_PATH,
      '--dry-run',
      '--batch=batch-1-top20',
    ],
    { cwd: REPO_ROOT, encoding: 'utf8' }
  );
  assert.match(dryRunOut, /\[dry-run\] 대상 10편/);
  assert.match(dryRunOut, /gyeonggi-north-guri-insect-ecology-center-parking/);
});
