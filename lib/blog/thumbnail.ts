import { resolveBlogPostOgImage } from '../seo/og-policy.ts';

export const BLOG_THUMBNAIL_WIDTH = 1200;
export const BLOG_THUMBNAIL_HEIGHT = 750;
export const BLOG_THUMBNAIL_MAX_BYTES = 150 * 1024;
export const BLOG_CARD_IMAGE_SIZES =
  '(min-width: 1120px) 308px, (min-width: 1024px) calc((100vw - 198px) / 3), (min-width: 768px) calc((100vw - 140px) / 2), (min-width: 640px) calc(100vw - 82px), calc(100vw - 66px)';
export const BLOG_THUMBNAIL_PATH_PATTERN =
  /^\/images\/blog\/([a-z0-9-]+)\/thumbnail-v([1-9]\d*)\.webp$/;

export type BlogThumbnailKind = 'illustration' | 'og_manual' | 'og_auto';
export type CardImageStage = 'primary' | 'fallback' | 'failed';

export interface BlogCardImageInput {
  slug: string;
  categorySlug: string;
  thumbnail?: string;
  ogImage?: string;
}

export interface BlogCardImageOptions {
  useThumbnail?: boolean;
}

export interface ResolvedBlogCardImage {
  primarySrc: string;
  fallbackSrc: string | null;
  isThumbnail: boolean;
  thumbnailKind: BlogThumbnailKind;
}

export function isValidBlogThumbnailPath(
  thumbnailPath: string,
  slug: string
): boolean {
  const match = BLOG_THUMBNAIL_PATH_PATTERN.exec(thumbnailPath);
  return match !== null && match[1] === slug;
}

export function resolveBlogCardImage(
  input: BlogCardImageInput,
  options?: BlogCardImageOptions
): ResolvedBlogCardImage {
  const fallbackOg = resolveBlogPostOgImage({
    slug: input.slug,
    categorySlug: input.categorySlug,
    ogImage: input.ogImage,
  });
  const ogKind: BlogThumbnailKind = input.ogImage ? 'og_manual' : 'og_auto';
  const trimmedThumbnail = input.thumbnail?.trim();

  if (options?.useThumbnail !== false && trimmedThumbnail) {
    return {
      primarySrc: trimmedThumbnail,
      fallbackSrc: fallbackOg,
      isThumbnail: true,
      thumbnailKind: 'illustration',
    };
  }

  return {
    primarySrc: fallbackOg,
    fallbackSrc: null,
    isThumbnail: false,
    thumbnailKind: ogKind,
  };
}

export function advanceCardImageState(
  stage: CardImageStage,
  hasFallback: boolean
): 'fallback' | 'failed' {
  if (stage === 'primary' && hasFallback) {
    return 'fallback';
  }
  return 'failed';
}
