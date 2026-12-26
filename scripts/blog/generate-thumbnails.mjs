import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  mkdirSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { getAllPosts } from '../../lib/blog/posts.ts';
import {
  THUMBNAIL_MAX_BYTES,
  VALID_PRIORITY_GROUPS,
  buildThumbnailPrompt,
  buildThumbnailPublicPath,
  extractInteractionImageBytes,
  insertThumbnailFrontmatter,
  resolveConvertArgs,
  validateSceneManifest,
} from './thumbnail-pipeline.mjs';

const REPO_ROOT = process.cwd();
const SCENES_PATH = path.join(REPO_ROOT, 'scripts/blog/thumbnail-scenes.json');
const DEFAULT_REF_IMAGE = path.join(
  REPO_ROOT,
  'docs/plans/2026-12-27-blog-list-thumbnails/concept.png'
);
const DEFAULT_MODEL = 'gemini-nano-banana-2.1';
const INTERACTIONS_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/interactions';
const INTERACTIONS_REVISION = '2026-05-20';
const IMPORT_EXTENSIONS = ['.webp', '.png', '.jpg', '.jpeg'];
const QUALITY_STEPS = [82, 74, 68];

const USAGE = [
  '사용법: pnpm generate-blog-thumbnails -- [옵션]',
  '',
  '조회·프롬프트 모드:',
  '  --status                    전체 95편 완료/잔여 수량 출력',
  '  --print-prompt=<slug>       단일 글의 완성 프롬프트 출력',
  '  --print-batch=<group>       우선순위 그룹의 완성 프롬프트 묶음 출력',
  '',
  '생성·적용 모드:',
  '  --all                       미전환 글 전체 생성',
  '  --batch=<group>             특정 그룹 생성 (batch-1-top20 등)',
  '  --category=<slug>           특정 카테고리 생성',
  '  --slug=<a,b>                특정 slug 목록 생성',
  '  --import-dir=<dir>          <slug>.{jpg,jpeg,png,webp} 일괄 변환·적용',
  '  --import=<slug>=<file>      단일 이미지 파일 변환·적용 (여러 번 가능)',
  '  --apply-frontmatter         기존 thumbnail-v1.webp가 있는 모든 글 frontmatter 동기화',
  '  --montage=<out.png>         대상(또는 전체 완료분) 300px 타일 시트 생성',
  '',
  '공통 옵션:',
  '  --dry-run                   API 호출 없이 대상·경로·프롬프트 요약만 출력',
  '  --force                     이미 thumbnail-v1.webp가 있어도 덮어쓰기',
  '  --limit=<n>                 최대 처리 수 제한',
  '  --concurrency=<n>           동시 API 요청 수 (기본 2)',
  `  --model=<id>                Gemini 이미지 모델 (기본 ${DEFAULT_MODEL})`,
  '  --ref=<path>                참조 스타일 이미지 경로',
].join('\n');

function readScenes() {
  const scenes = JSON.parse(readFileSync(SCENES_PATH, 'utf8'));
  const posts = getAllPosts();
  const errors = validateSceneManifest(scenes, posts);
  if (errors.length > 0) {
    throw new Error(
      `장면 설계표 검증 실패 (${errors.length}건):\n- ${errors.join('\n- ')}`
    );
  }
  return { scenes, posts };
}

function thumbnailDiskPath(slug) {
  return path.join(
    REPO_ROOT,
    'public',
    buildThumbnailPublicPath(slug).slice(1)
  );
}

function postDiskPath(categorySlug, slug) {
  return path.join(REPO_ROOT, 'content/posts', categorySlug, `${slug}.md`);
}

function hasThumbnailFile(slug) {
  return existsSync(thumbnailDiskPath(slug));
}

function inspectImageDimensions(filePath) {
  const output = execFileSync(
    'magick',
    ['identify', '-format', '%w %h', filePath],
    {
      encoding: 'utf8',
    }
  ).trim();
  const [widthStr, heightStr] = output.split(/\s+/);
  return { width: Number(widthStr), height: Number(heightStr) };
}

function convertToThumbnailWebp(srcPath, slug) {
  const destPath = thumbnailDiskPath(slug);
  mkdirSync(path.dirname(destPath), { recursive: true });
  const { width, height } = inspectImageDimensions(srcPath);

  for (const quality of QUALITY_STEPS) {
    const args = resolveConvertArgs({
      width,
      height,
      srcPath,
      destPath,
      quality,
    });
    execFileSync('magick', args);
    const size = statSync(destPath).size;
    if (size <= THUMBNAIL_MAX_BYTES) {
      return { destPath, size, quality };
    }
  }

  const finalSize = statSync(destPath).size;
  throw new Error(
    `${slug}: 최저 품질에서도 150KB를 초과했습니다 (${finalSize}B).`
  );
}

function syncPostFrontmatter(entry) {
  const mdPath = postDiskPath(entry.categorySlug, entry.slug);
  if (!existsSync(mdPath)) {
    throw new Error(`게시글 파일을 찾을 수 없습니다: ${mdPath}`);
  }
  const original = readFileSync(mdPath, 'utf8');
  const thumbnailPath = buildThumbnailPublicPath(entry.slug);
  const updated = insertThumbnailFrontmatter(original, thumbnailPath);
  if (updated !== original) {
    writeFileSync(mdPath, updated, 'utf8');
    return true;
  }
  return false;
}

function printStatus(scenes, posts) {
  const postBySlug = new Map(posts.map(post => [post.slug, post]));
  const total = scenes.length;
  const doneCount = scenes.filter(entry => {
    const post = postBySlug.get(entry.slug);
    return hasThumbnailFile(entry.slug) && Boolean(post?.thumbnail);
  }).length;

  console.log(
    `전체 공개 글: ${total}편 / 완료: ${doneCount}편 / 잔여: ${total - doneCount}편`
  );
  console.log('\n[우선순위 그룹별]');
  for (const group of VALID_PRIORITY_GROUPS) {
    const groupEntries = scenes.filter(entry => entry.priorityGroup === group);
    const groupDone = groupEntries.filter(entry => {
      const post = postBySlug.get(entry.slug);
      return hasThumbnailFile(entry.slug) && Boolean(post?.thumbnail);
    }).length;
    console.log(
      `  - ${group}: ${groupDone}/${groupEntries.length} (잔여 ${groupEntries.length - groupDone})`
    );
  }

  console.log('\n[카테고리별]');
  const categories = [
    ...new Set(scenes.map(entry => entry.categorySlug)),
  ].sort();
  for (const category of categories) {
    const catEntries = scenes.filter(entry => entry.categorySlug === category);
    const catDone = catEntries.filter(entry => {
      const post = postBySlug.get(entry.slug);
      return hasThumbnailFile(entry.slug) && Boolean(post?.thumbnail);
    }).length;
    console.log(
      `  - ${category}: ${catDone}/${catEntries.length} (잔여 ${catEntries.length - catDone})`
    );
  }
}

function selectTargets(scenes, values) {
  let targets = scenes;
  if (values.batch) {
    targets = targets.filter(entry => entry.priorityGroup === values.batch);
  }
  if (values.category) {
    targets = targets.filter(entry => entry.categorySlug === values.category);
  }
  if (values.slug) {
    const requested = new Set(
      values.slug
        .split(',')
        .map(item => item.trim())
        .filter(Boolean)
    );
    targets = targets.filter(entry => requested.has(entry.slug));
    for (const slug of requested) {
      if (!scenes.some(entry => entry.slug === slug)) {
        throw new Error(`설계표에 없는 slug입니다: ${slug}`);
      }
    }
  }
  if (!values.force) {
    targets = targets.filter(entry => !hasThumbnailFile(entry.slug));
  }
  if (values.limit !== undefined) {
    const limit = Number(values.limit);
    if (!Number.isInteger(limit) || limit <= 0) {
      throw new Error('--limit에는 1 이상의 정수를 입력하세요.');
    }
    targets = targets.slice(0, limit);
  }
  return targets;
}

function isDailyQuotaExhausted(message) {
  return /quota|exhausted|reset after/i.test(message);
}

async function generateSingleImage({
  apiKey,
  model,
  refBase64,
  refMime,
  prompt,
}) {
  const input = refBase64
    ? [
        { type: 'text', text: prompt },
        { type: 'image', mime_type: refMime, data: refBase64 },
      ]
    : prompt;

  const body = JSON.stringify({
    model,
    input,
    response_format: {
      type: 'image',
      aspect_ratio: '3:2',
      image_size: '1K',
    },
  });

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await fetch(INTERACTIONS_ENDPOINT, {
      method: 'POST',
      headers: {
        'x-goog-api-key': apiKey,
        'Content-Type': 'application/json',
        'Api-Revision': INTERACTIONS_REVISION,
      },
      body,
    });

    if (response.ok) {
      const payload = await response.json();
      return extractInteractionImageBytes(payload);
    }

    const errorText = await response.text();
    const isTransient = response.status === 503 || response.status === 429;
    if (isTransient && !isDailyQuotaExhausted(errorText) && attempt < 2) {
      const waitMs = 1500 * 2 ** attempt;
      await new Promise(resolve => setTimeout(resolve, waitMs));
      continue;
    }

    const error = new Error(
      `Gemini API 오류 (${response.status}): ${errorText.slice(0, 300)}`
    );
    error.isQuotaStop =
      response.status === 429 && isDailyQuotaExhausted(errorText);
    throw error;
  }

  throw new Error('재시도 한도를 초과했습니다.');
}

async function runGeneration(targets, values) {
  if (targets.length === 0) {
    console.log('생성할 미전환 대상이 없습니다.');
    return;
  }

  if (values['dry-run']) {
    console.log(`[dry-run] 대상 ${targets.length}편`);
    for (const entry of targets) {
      console.log(
        `  - [${entry.priorityGroup}] ${entry.categorySlug}/${entry.slug} -> ${buildThumbnailPublicPath(entry.slug)}`
      );
      console.log(`    scene: ${entry.scene}`);
    }
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    console.error(
      'GEMINI_API_KEY가 설정되지 않았습니다.\n' +
        '1) .env에 GEMINI_API_KEY를 추가한 뒤 재실행하거나,\n' +
        '2) --print-prompt=<slug> / --print-batch=<group>으로 프롬프트를 뽑아 생성한 뒤 --import-dir=<dir>로 변환·적용하세요.'
    );
    process.exit(1);
  }

  const model = values.model || DEFAULT_MODEL;
  const concurrency = Number(values.concurrency || '2');
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 8) {
    throw new Error('--concurrency에는 1~8 사이의 정수를 입력하세요.');
  }

  const refPath = values.ref ? path.resolve(values.ref) : DEFAULT_REF_IMAGE;
  const hasRef = existsSync(refPath);
  const refBase64 = hasRef ? readFileSync(refPath).toString('base64') : null;
  const refMime =
    refPath.endsWith('.jpg') || refPath.endsWith('.jpeg')
      ? 'image/jpeg'
      : 'image/png';

  const tempDir = mkdtempSync(path.join(tmpdir(), 'zento-blog-thumbs-'));
  let nextIndex = 0;
  let completed = 0;
  let failed = 0;
  let quotaStopped = false;

  const worker = async () => {
    while (!quotaStopped) {
      const idx = nextIndex;
      nextIndex += 1;
      if (idx >= targets.length) return;

      const entry = targets[idx];
      const prompt = buildThumbnailPrompt(entry);
      try {
        const { bytes, mimeType } = await generateSingleImage({
          apiKey,
          model,
          refBase64,
          refMime,
          prompt,
        });
        const ext = mimeType.includes('jpeg') ? '.jpg' : '.png';
        const tempPath = path.join(tempDir, `${entry.slug}${ext}`);
        writeFileSync(tempPath, bytes);
        const { size, quality } = convertToThumbnailWebp(tempPath, entry.slug);
        syncPostFrontmatter(entry);
        completed += 1;
        console.log(
          `[${completed}/${targets.length}] OK ${entry.categorySlug}/${entry.slug} (q=${quality}, ${(size / 1024).toFixed(1)}KB)`
        );
      } catch (error) {
        failed += 1;
        console.error(
          `FAIL ${entry.categorySlug}/${entry.slug}: ${error.message}`
        );
        if (error.isQuotaStop) {
          quotaStopped = true;
          console.error(
            '할당량 소진이 감지돼 나머지 요청을 중단하고 진행분을 보존했습니다.'
          );
          return;
        }
      }
    }
  };

  try {
    await Promise.all(
      Array.from({ length: Math.min(concurrency, targets.length) }, () =>
        worker()
      )
    );
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }

  console.log(`\n완료: ${completed}편 / 실패: ${failed}편`);
  if (failed > 0 || quotaStopped) {
    process.exit(1);
  }
}

function runImports(scenes, values) {
  const bySlug = new Map(scenes.map(entry => [entry.slug, entry]));
  const items = [];

  if (values['import-dir']) {
    const dir = path.resolve(values['import-dir']);
    for (const entry of scenes) {
      if (!values.force && hasThumbnailFile(entry.slug)) continue;
      const found = IMPORT_EXTENSIONS.map(ext =>
        path.join(dir, `${entry.slug}${ext}`)
      ).find(file => existsSync(file));
      if (found) items.push({ entry, file: found });
    }
  }

  for (const spec of values.import || []) {
    const eqIndex = spec.indexOf('=');
    if (eqIndex <= 0) {
      throw new Error(`--import 형식 오류(<slug>=<file>): ${spec}`);
    }
    const slug = spec.slice(0, eqIndex).trim();
    const file = path.resolve(spec.slice(eqIndex + 1).trim());
    const entry = bySlug.get(slug);
    if (!entry) throw new Error(`설계표에 없는 slug입니다: ${slug}`);
    if (!existsSync(file)) throw new Error(`파일이 없습니다: ${file}`);
    items.push({ entry, file });
  }

  if (items.length === 0) {
    console.log('가져올 이미지 파일이 없습니다.');
    return;
  }

  for (const { entry, file } of items) {
    const { size, quality } = convertToThumbnailWebp(file, entry.slug);
    syncPostFrontmatter(entry);
    console.log(
      `IMPORTED ${entry.categorySlug}/${entry.slug} (q=${quality}, ${(size / 1024).toFixed(1)}KB)`
    );
  }
}

function createMontage(scenes, outFile, values) {
  let targets = scenes;
  if (values.batch) {
    targets = targets.filter(entry => entry.priorityGroup === values.batch);
  }
  if (values.category) {
    targets = targets.filter(entry => entry.categorySlug === values.category);
  }
  const files = targets
    .map(entry => thumbnailDiskPath(entry.slug))
    .filter(file => existsSync(file));
  if (files.length === 0) {
    throw new Error('몽타주로 묶을 썸네일 WebP 파일이 없습니다.');
  }

  const resolvedOut = path.resolve(outFile);
  mkdirSync(path.dirname(resolvedOut), { recursive: true });
  const cols = Math.min(5, files.length);
  const rows = Math.ceil(files.length / cols);
  execFileSync('magick', [
    'montage',
    ...files,
    '-tile',
    `${cols}x${rows}`,
    '-geometry',
    '300x188+8+8',
    '-background',
    '#e8e0cf',
    resolvedOut,
  ]);
  console.log(`몽타주 생성 완료 (${files.length}장): ${resolvedOut}`);
}

// pnpm이 그대로 넘기는 맨 앞의 '--'는 버린다.
const argv = process.argv.slice(process.argv[2] === '--' ? 3 : 2);

const { values } = parseArgs({
  args: argv,
  options: {
    status: { type: 'boolean' },
    'print-prompt': { type: 'string' },
    'print-batch': { type: 'string' },
    all: { type: 'boolean' },
    batch: { type: 'string' },
    category: { type: 'string' },
    slug: { type: 'string' },
    'import-dir': { type: 'string' },
    import: { type: 'string', multiple: true },
    'apply-frontmatter': { type: 'boolean' },
    montage: { type: 'string' },
    'dry-run': { type: 'boolean' },
    force: { type: 'boolean' },
    limit: { type: 'string' },
    concurrency: { type: 'string' },
    model: { type: 'string' },
    ref: { type: 'string' },
    help: { type: 'boolean', short: 'h' },
  },
  strict: true,
});

if (values.help) {
  console.log(USAGE);
  process.exit(0);
}

const { scenes, posts } = readScenes();

if (values.status) {
  printStatus(scenes, posts);
} else if (values['print-prompt']) {
  const entry = scenes.find(item => item.slug === values['print-prompt']);
  if (!entry) {
    throw new Error(`설계표에 없는 slug입니다: ${values['print-prompt']}`);
  }
  console.log(buildThumbnailPrompt(entry));
} else if (values['print-batch']) {
  const groupEntries = scenes.filter(
    item => item.priorityGroup === values['print-batch']
  );
  if (groupEntries.length === 0) {
    throw new Error(`대상이 없는 그룹입니다: ${values['print-batch']}`);
  }
  for (const entry of groupEntries) {
    console.log(`=== ${entry.categorySlug}/${entry.slug} ===`);
    console.log(buildThumbnailPrompt(entry));
    console.log('');
  }
} else if (values['apply-frontmatter']) {
  let updated = 0;
  for (const entry of scenes) {
    if (hasThumbnailFile(entry.slug) && syncPostFrontmatter(entry)) {
      updated += 1;
      console.log(`UPDATED ${entry.categorySlug}/${entry.slug}`);
    }
  }
  console.log(`frontmatter 동기화 완료: ${updated}편 갱신`);
} else if (values['import-dir'] || values.import?.length) {
  runImports(scenes, values);
} else if (values.montage) {
  createMontage(scenes, values.montage, values);
} else if (values.all || values.batch || values.category || values.slug) {
  const targets = selectTargets(scenes, values);
  await runGeneration(targets, values);
} else {
  printStatus(scenes, posts);
  console.log('\n자세한 옵션은 --help를 확인하세요.');
}
