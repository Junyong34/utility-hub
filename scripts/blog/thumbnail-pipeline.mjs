export const THUMBNAIL_WIDTH = 1200;
export const THUMBNAIL_HEIGHT = 750;
export const THUMBNAIL_MAX_BYTES = 150 * 1024;
export const THUMBNAIL_DEFAULT_VERSION = 1;

export const VALID_PRIORITY_GROUPS = [
  'done-top10',
  'batch-1-top20',
  'batch-2-non-parking',
  'batch-3-parking-major',
  'batch-4-parking-rest',
];

export const SHARED_ART_DIRECTION = [
  'Generate ONE standalone 3:2 landscape blog thumbnail illustration matching the exact cut-paper editorial style, matte stacked paper texture, warm soft lighting, and Zento cream/brown/sand/orange palette of the reference image (SINGLE scene, NOT a grid, NOT a contact sheet, NO divider lines).',
  'Full-bleed flat solid pale cream background (#fff8e7) edge-to-edge, no border or frame.',
  'Palette: #fff8e7 background, ink brown (#211712) structural details and outlines, warm sand (#f3d997) secondary surfaces, ivory paper highlights, and ONE vivid tangerine-orange (#ff6a00) focal accent.',
  'Slightly elevated 3/4 angled still-life view, soft warm light from upper left, short soft shadow to lower right.',
  'Centered two-object interactive cluster filling about 70% of the frame with generous clean cream margin (12%+ on all four sides), clearly legible at 300px wide.',
  'STRICTLY NO text, letters, numbers, Hangul, Latin characters, logos, watermarks, faces, people, or extra decorative ornaments.',
].join('\n');

const FEE_UNVERIFIED_FORBIDDEN_SCENE_PATTERN =
  /\b(coin|coins|fee|fees|free sign|kiosk|receipt|ticket|tickets)\b/i;

export function buildThumbnailPublicPath(
  slug,
  version = THUMBNAIL_DEFAULT_VERSION
) {
  return `/images/blog/${slug}/thumbnail-v${version}.webp`;
}

export function buildThumbnailPrompt(entry) {
  const avoidItems = Array.isArray(entry.avoid) ? entry.avoid : [];
  const avoidLine =
    avoidItems.length > 0 ? `Extra exclusions: ${avoidItems.join(', ')}.` : '';

  return [SHARED_ART_DIRECTION, `Scene subject: ${entry.scene}`, avoidLine]
    .filter(Boolean)
    .join('\n\n');
}

export function insertThumbnailFrontmatter(markdownContent, thumbnailPath) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/.exec(markdownContent);
  if (!match) {
    throw new Error('YAML frontmatter 블록을 찾을 수 없습니다.');
  }

  const newline = markdownContent.includes('\r\n') ? '\r\n' : '\n';
  const rawFrontmatter = match[1];
  const closing = match[2];
  const rest = markdownContent.slice(match[0].length);
  const lines = rawFrontmatter.split(/\r?\n/);
  const thumbnailLine = `thumbnail: '${thumbnailPath}'`;

  const existingIndex = lines.findIndex(line => /^thumbnail:\s*/.test(line));
  let updatedLines;

  if (existingIndex >= 0) {
    updatedLines = [...lines];
    updatedLines[existingIndex] = thumbnailLine;
  } else {
    const ogIndex = lines.findIndex(line => /^ogImage:\s*/.test(line));
    const categorySlugIndex = lines.findIndex(line =>
      /^categorySlug:\s*/.test(line)
    );
    const insertAt =
      ogIndex >= 0
        ? ogIndex + 1
        : categorySlugIndex >= 0
          ? categorySlugIndex + 1
          : lines.length;

    updatedLines = [
      ...lines.slice(0, insertAt),
      thumbnailLine,
      ...lines.slice(insertAt),
    ];
  }

  return `---${newline}${updatedLines.join(newline)}${newline}---${closing}${rest}`;
}

export function extractInteractionImageBytes(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('이미지 API 응답 형식이 올바르지 않습니다.');
  }

  const direct = payload.output_image;
  const outputImage =
    direct && typeof direct.data === 'string' && direct.data.length > 0
      ? direct
      : Array.isArray(payload.outputs)
        ? payload.outputs.find(
            item =>
              item &&
              item.type === 'image' &&
              typeof item.data === 'string' &&
              item.data.length > 0
          )
        : null;

  if (!outputImage) {
    throw new Error('이미지 API 응답에 생성된 이미지 데이터가 없습니다.');
  }

  const bytes = Buffer.from(outputImage.data, 'base64');
  if (bytes.length === 0) {
    throw new Error('디코딩된 이미지 데이터가 비어 있습니다.');
  }

  return {
    bytes,
    mimeType:
      typeof outputImage.mime_type === 'string'
        ? outputImage.mime_type
        : 'image/png',
  };
}

export function resolveConvertArgs({
  width,
  height,
  srcPath,
  destPath,
  quality = 82,
}) {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new Error(`유효하지 않은 원본 이미지 크기입니다: ${width}x${height}`);
  }

  const ratio = width / height;
  if (ratio < 1.58) {
    const scaledWidth = Math.round(ratio * THUMBNAIL_HEIGHT);
    const offsetX = -Math.floor((THUMBNAIL_WIDTH - scaledWidth) / 2);
    const viewport = `${THUMBNAIL_WIDTH}x${THUMBNAIL_HEIGHT}${offsetX >= 0 ? `+${offsetX}` : offsetX}+0`;
    return [
      srcPath,
      '-resize',
      `x${THUMBNAIL_HEIGHT}`,
      '-virtual-pixel',
      'Edge',
      '-set',
      'option:distort:viewport',
      viewport,
      '-distort',
      'SRT',
      '0',
      '+repage',
      '-strip',
      '-define',
      'webp:method=6',
      '-quality',
      String(quality),
      destPath,
    ];
  }

  return [
    srcPath,
    '-resize',
    `${THUMBNAIL_WIDTH}x${THUMBNAIL_HEIGHT}^`,
    '-gravity',
    'center',
    '-extent',
    `${THUMBNAIL_WIDTH}x${THUMBNAIL_HEIGHT}`,
    '-strip',
    '-define',
    'webp:method=6',
    '-quality',
    String(quality),
    destPath,
  ];
}

export function validateSceneManifest(entries, publishedPosts) {
  const errors = [];
  if (!Array.isArray(entries)) {
    return ['장면 설계표는 배열이어야 합니다.'];
  }

  const postBySlug = new Map(publishedPosts.map(post => [post.slug, post]));
  const seenSlugs = new Set();
  const seenScenes = new Map();
  const seenObjectPairs = new Map();
  const validGroups = new Set(VALID_PRIORITY_GROUPS);

  for (const [index, entry] of entries.entries()) {
    const label = entry?.slug || `entries[${index}]`;
    for (const field of [
      'slug',
      'categorySlug',
      'priorityGroup',
      'readerQuestion',
      'primaryObject',
      'secondaryObject',
      'scene',
    ]) {
      if (typeof entry?.[field] !== 'string' || !entry[field].trim()) {
        errors.push(`${label}: 필수 필드 '${field}'가 비어 있습니다.`);
      }
    }

    if (!Array.isArray(entry?.avoid)) {
      errors.push(`${label}: 'avoid'는 문자열 배열이어야 합니다.`);
    }

    if (
      typeof entry?.priorityGroup === 'string' &&
      !validGroups.has(entry.priorityGroup)
    ) {
      errors.push(
        `${label}: 허용되지 않은 priorityGroup(${entry.priorityGroup})입니다.`
      );
    }

    if (typeof entry?.slug === 'string') {
      if (seenSlugs.has(entry.slug)) {
        errors.push(`${label}: slug가 중복됩니다.`);
      }
      seenSlugs.add(entry.slug);

      const post = postBySlug.get(entry.slug);
      if (!post) {
        errors.push(`${label}: 공개 글 목록에 없는 slug입니다.`);
      } else if (post.categorySlug !== entry.categorySlug) {
        errors.push(
          `${label}: categorySlug 불일치 (설계표=${entry.categorySlug}, 실제=${post.categorySlug})`
        );
      }
    }

    if (typeof entry?.scene === 'string' && entry.scene.trim()) {
      const normalizedScene = entry.scene
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ' ');
      const existingSceneOwner = seenScenes.get(normalizedScene);
      if (existingSceneOwner) {
        errors.push(`${label}: scene이 ${existingSceneOwner}와 중복됩니다.`);
      } else {
        seenScenes.set(normalizedScene, label);
      }

      const avoidsFee =
        Array.isArray(entry.avoid) &&
        entry.avoid.some(item =>
          String(item).toLowerCase().includes('no fee or free badges')
        );
      if (
        avoidsFee &&
        FEE_UNVERIFIED_FORBIDDEN_SCENE_PATTERN.test(entry.scene)
      ) {
        errors.push(
          `${label}: 요금 미확인 글의 scene에 요금/무료/티켓/영수증 관련 표현이 포함돼 있습니다.`
        );
      }
    }

    if (
      typeof entry?.primaryObject === 'string' &&
      entry.primaryObject.trim() &&
      typeof entry?.secondaryObject === 'string' &&
      entry.secondaryObject.trim()
    ) {
      const pairKey = [
        entry.primaryObject.trim().toLowerCase(),
        entry.secondaryObject.trim().toLowerCase(),
      ]
        .sort()
        .join(' + ');
      const existingPairOwner = seenObjectPairs.get(pairKey);
      if (existingPairOwner) {
        errors.push(
          `${label}: 사물 조합(${pairKey})이 ${existingPairOwner}와 중복됩니다.`
        );
      } else {
        seenObjectPairs.set(pairKey, label);
      }
    }
  }

  for (const post of publishedPosts) {
    if (!seenSlugs.has(post.slug)) {
      errors.push(
        `${post.categorySlug}/${post.slug}: 장면 설계표에서 누락됐습니다.`
      );
    }
  }

  return errors;
}
