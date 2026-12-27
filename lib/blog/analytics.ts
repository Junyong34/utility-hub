import type { BlogThumbnailKind } from './thumbnail.ts';

export const BLOG_CLICK_SOURCE_STORAGE_KEY = 'zento:blog-click-source';
export const BLOG_CLICK_SOURCE_TTL_MS = 10 * 60 * 1000;
export const BLOG_CARD_VIEW_DWELL_MS = 1000;
export const BLOG_READ_VISIBLE_MS = 15_000;
export const BLOG_READ_SCROLL_RATIO = 0.25;

export type BlogListType = 'all' | 'category' | 'search';
export type BlogExperimentVariant = 'thumbnail_v1' | 'og_baseline';
export type BlogViewportGroup = 'mobile' | 'desktop';

export interface BlogClickSource {
  postKey: string;
  listType: BlogListType;
  page: number;
  position: number;
  experimentVariant: BlogExperimentVariant;
  thumbnailKind: BlogThumbnailKind;
  viewportGroup: BlogViewportGroup;
  clickedAt: number;
}

export interface BlogListViewInput {
  listType: BlogListType;
  categorySlug: string;
  page: number;
  experimentVariant: BlogExperimentVariant;
  viewportGroup: BlogViewportGroup;
}

export interface BlogCardEventInput {
  postKey: string;
  categorySlug: string;
  listType: BlogListType;
  page: number;
  position: number;
  experimentVariant: BlogExperimentVariant;
  thumbnailKind: BlogThumbnailKind;
  viewportGroup: BlogViewportGroup;
}

export function getBlogViewportGroup(innerWidth: number): BlogViewportGroup {
  return innerWidth < 768 ? 'mobile' : 'desktop';
}

export function buildBlogPostKey(categorySlug: string, slug: string): string {
  return `${categorySlug}/${slug}`;
}

export function buildBlogListViewParams(input: BlogListViewInput) {
  return {
    list_type: input.listType,
    category_slug: input.categorySlug,
    page: input.page,
    experiment_variant: input.experimentVariant,
    viewport_group: input.viewportGroup,
  };
}

export function buildBlogCardEventParams(input: BlogCardEventInput) {
  return {
    post_key: input.postKey,
    category_slug: input.categorySlug,
    list_type: input.listType,
    page: input.page,
    position: input.position,
    experiment_variant: input.experimentVariant,
    thumbnail_kind: input.thumbnailKind,
    viewport_group: input.viewportGroup,
  };
}

export function buildBlogPostReadParams(input: BlogCardEventInput) {
  return buildBlogCardEventParams(input);
}

export function serializeBlogClickSource(source: BlogClickSource): string {
  return JSON.stringify(source);
}

const VALID_LIST_TYPES = new Set<string>(['all', 'category', 'search']);
const VALID_VARIANTS = new Set<string>(['thumbnail_v1', 'og_baseline']);
const VALID_THUMBNAIL_KINDS = new Set<string>([
  'illustration',
  'og_manual',
  'og_auto',
]);
const VALID_VIEWPORT_GROUPS = new Set<string>(['mobile', 'desktop']);

export function parseAndMatchBlogClickSource(
  raw: string | null,
  postKey: string,
  nowMs: number
): BlogClickSource | null {
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<BlogClickSource> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.postKey !== postKey) return null;
    if (
      typeof parsed.clickedAt !== 'number' ||
      !Number.isFinite(parsed.clickedAt)
    ) {
      return null;
    }

    const elapsed = nowMs - parsed.clickedAt;
    if (elapsed < 0 || elapsed > BLOG_CLICK_SOURCE_TTL_MS) {
      return null;
    }

    if (
      !parsed.listType ||
      !VALID_LIST_TYPES.has(parsed.listType) ||
      typeof parsed.page !== 'number' ||
      !Number.isFinite(parsed.page) ||
      typeof parsed.position !== 'number' ||
      !Number.isFinite(parsed.position) ||
      !parsed.experimentVariant ||
      !VALID_VARIANTS.has(parsed.experimentVariant) ||
      !parsed.thumbnailKind ||
      !VALID_THUMBNAIL_KINDS.has(parsed.thumbnailKind) ||
      !parsed.viewportGroup ||
      !VALID_VIEWPORT_GROUPS.has(parsed.viewportGroup)
    ) {
      return null;
    }

    return {
      postKey: parsed.postKey,
      listType: parsed.listType,
      page: parsed.page,
      position: parsed.position,
      experimentVariant: parsed.experimentVariant,
      thumbnailKind: parsed.thumbnailKind,
      viewportGroup: parsed.viewportGroup,
      clickedAt: parsed.clickedAt,
    };
  } catch {
    return null;
  }
}

export function hasReachedReadDepth(input: {
  articleTop: number;
  articleHeight: number;
  viewportHeight: number;
}): boolean {
  const { articleTop, articleHeight, viewportHeight } = input;
  if (articleHeight <= 0) return false;
  if (articleTop + articleHeight <= viewportHeight) return true;
  return (
    (viewportHeight - articleTop) / articleHeight >= BLOG_READ_SCROLL_RATIO
  );
}
