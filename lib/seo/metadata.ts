import type { Metadata } from 'next';
import { BRAND_ASSET_VERSION } from '../../config/brand.ts';
import { SITE_CONFIG } from '../../config/site.ts';
import type { SEOMetadata } from '../../types/seo.ts';
import { resolveBlogPostOgImage } from './og-policy.ts';

export { SITE_CONFIG } from '../../config/site.ts';

/**
 * 정적 `/og-images/` 경로에 브랜드 자산 버전 쿼리를 붙여 외부 SNS 캐시를 무효화한다.
 */
export function resolveOgImageUrl(
  ogImageUrl: string,
  siteUrl: string = SITE_CONFIG.url,
  version: string = BRAND_ASSET_VERSION
): string {
  if (ogImageUrl.startsWith('http')) {
    return ogImageUrl;
  }

  const versionedPath =
    ogImageUrl.startsWith('/og-images/') && !ogImageUrl.includes('?')
      ? `${ogImageUrl}?v=${version}`
      : ogImageUrl;

  return `${siteUrl}${versionedPath}`;
}

/**
 * Next.js Metadata 생성 헬퍼
 */
export function generateMetadata(seo: SEOMetadata): Metadata {
  const {
    title,
    description,
    keywords,
    canonical,
    rssUrl,
    ogImage,
    ogType = 'website',
    publishedTime,
    modifiedTime,
    authors,
    section,
    tags,
    robots: robotsOverride,
  } = seo;

  // OG 이미지 처리
  const ogImageUrl = ogImage || SITE_CONFIG.ogImage;
  const fullOgImageUrl = resolveOgImageUrl(ogImageUrl);
  const robots = {
    index: robotsOverride?.index ?? true,
    follow: robotsOverride?.follow ?? true,
  };

  // 기본 메타데이터
  const metadata: Metadata = {
    title: {
      default: title,
      template: `%s | ${SITE_CONFIG.name}`,
    },
    description,
    keywords: keywords?.join(', '),
    authors: authors?.map(name => ({ name })),
    creator: SITE_CONFIG.author,
    publisher: SITE_CONFIG.author,

    // Alternate links (canonical 및 RSS 자동 발견 포함)
    alternates:
      canonical || rssUrl
        ? {
            ...(canonical ? { canonical } : {}),
            ...(rssUrl ? { types: { 'application/rss+xml': rssUrl } } : {}),
          }
        : undefined,

    // Open Graph
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: SITE_CONFIG.name,
      locale: SITE_CONFIG.locale,
      type: ogType,
      images: [
        {
          url: fullOgImageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
      ...(ogType === 'article' && {
        publishedTime,
        modifiedTime,
        section,
        tags,
        authors,
      }),
    },

    // Twitter Card
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [fullOgImageUrl],
      // creator: '@yourusername', // 실제 계정 생성 후 교체
    },

    // 추가 메타 태그
    robots: {
      index: robots.index,
      follow: robots.follow,
      googleBot: {
        index: robots.index,
        follow: robots.follow,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },

    // Verification (필요시 설정)
    verification: {
      // google: 'your-google-verification-code',
      // yandex: 'your-yandex-verification-code',
      // bing: 'your-bing-verification-code',
    },
  };

  return metadata;
}

/**
 * 블로그 포스트 메타데이터 생성
 */
export function generateBlogPostMetadata(post: {
  title: string;
  excerpt: string;
  date: string;
  author: string;
  tags: string[];
  slug: string;
  categorySlug: string;
  ogImage?: string;
  updatedAt?: string;
}): Metadata {
  const url = `${SITE_CONFIG.url}/blog/${post.categorySlug}/${post.slug}`;
  const publishedTime = new Date(post.date).toISOString();
  const modifiedTime = post.updatedAt
    ? new Date(post.updatedAt).toISOString()
    : publishedTime;

  return generateMetadata({
    title: post.title,
    description: post.excerpt,
    canonical: url,
    rssUrl: `${SITE_CONFIG.url}/rss.xml`,
    ogImage: resolveBlogPostOgImage({
      slug: post.slug,
      categorySlug: post.categorySlug,
      ogImage: post.ogImage,
    }),
    ogType: 'article',
    publishedTime,
    modifiedTime,
    authors: [post.author],
    tags: post.tags,
    keywords: post.tags,
  });
}
