import type { SitemapEntry } from '../../types/seo.ts';
import { getAllPosts, getAllCategories } from '../blog/posts.ts';
import {
  buildBlogPaginationHref,
  queryBlogPostsPage,
} from '../blog/pagination.ts';
import { SITE_CONFIG } from './metadata.ts';
import { getAllToolConfigs } from '../../modules/tools/catalog/public.ts';
import { pickLatestDate } from './date-utils.ts';

function getLatestPostDate(): string | undefined {
  return pickLatestDate(getAllPosts().map(getPostLastModified));
}

function getPostLastModified(post: {
  date: string;
  updatedAt?: string;
}): string {
  return post.updatedAt ?? post.date;
}

function getLatestToolDate(): string | undefined {
  return pickLatestDate(
    getAllToolConfigs().map(tool => tool.updatedAt ?? tool.publishedAt)
  );
}

/**
 * 정적 페이지용 사이트맵 엔트리 생성
 * (Next.js 라우트(app/(meta)/sitemap.ts)에서 사용하는 원본 데이터)
 */
export function collectStaticPageEntries(): SitemapEntry[] {
  const latestPostDate = getLatestPostDate();
  const latestToolDate = getLatestToolDate();

  return [
    {
      url: SITE_CONFIG.url,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    // 주거·생활비 주제 허브. /mortgage-rates는 예시 데이터(noindex) 동안,
    // 입주·이사 플래너(/tools/move-in-planner/**)는 정식 공개 전까지 제외한다.
    {
      url: `${SITE_CONFIG.url}/home-buying`,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${SITE_CONFIG.url}/home-buying/apartments`,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${SITE_CONFIG.url}/home-buying/apartments/report`,
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    {
      url: `${SITE_CONFIG.url}/moving`,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${SITE_CONFIG.url}/blog`,
      lastModified: latestPostDate,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${SITE_CONFIG.url}/benefits`,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${SITE_CONFIG.url}/tools`,
      lastModified: latestToolDate,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    // Note: 개별 Tool 페이지는 collectToolEntries()에서 자동으로 생성됨
    {
      url: `${SITE_CONFIG.url}/about`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${SITE_CONFIG.url}/faq`,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
  ];
}

/**
 * 블로그 포스트용 사이트맵 엔트리 생성
 */
export function collectBlogPostEntries(): SitemapEntry[] {
  const posts = getAllPosts();

  return posts.map(post => ({
    url: `${SITE_CONFIG.url}/blog/${post.categorySlug}/${post.slug}`,
    lastModified: getPostLastModified(post),
    changeFrequency: 'monthly' as const,
    priority: 0.8,
  }));
}

/**
 * 블로그 카테고리 페이지용 사이트맵 엔트리 생성
 */
export function collectBlogCategoryEntries(): SitemapEntry[] {
  const categories = getAllCategories();
  const posts = getAllPosts();

  return categories.map(category => ({
    url: `${SITE_CONFIG.url}/blog/${category.slug}`,
    lastModified: pickLatestDate(
      posts
        .filter(post => post.categorySlug === category.slug)
        .map(getPostLastModified)
    ),
    changeFrequency: 'weekly' as const,
    priority: 0.75,
  }));
}

/**
 * 블로그 목록 페이지네이션 사이트맵 엔트리 생성
 */
export function collectBlogPaginationEntries(): SitemapEntry[] {
  const posts = getAllPosts();
  const globalEntries = buildBlogPaginationEntries({
    totalPages: queryBlogPostsPage(posts).totalPages,
    priority: 0.72,
  });

  const categoryEntries = getAllCategories().flatMap(category => {
    const categoryPosts = posts.filter(
      post => post.categorySlug === category.slug
    );
    return buildBlogPaginationEntries({
      categorySlug: category.slug,
      totalPages: queryBlogPostsPage(categoryPosts).totalPages,
      priority: 0.68,
    });
  });

  return [...globalEntries, ...categoryEntries];
}

function buildBlogPaginationEntries({
  categorySlug,
  totalPages,
  priority,
}: {
  categorySlug?: string;
  totalPages: number;
  priority: number;
}): SitemapEntry[] {
  if (totalPages <= 1) {
    return [];
  }

  return Array.from({ length: totalPages - 1 }, (_, index) => {
    const page = index + 2;

    return {
      url: `${SITE_CONFIG.url}${buildBlogPaginationHref({
        categorySlug,
        page,
        totalPages,
      })}`,
      changeFrequency: 'weekly' as const,
      priority,
    };
  });
}

/**
 * Tool 페이지 및 서브페이지 사이트맵 엔트리 생성
 * TOOL_CONFIGS에서 자동으로 모든 Tool을 가져와 sitemap에 포함
 */
export function collectToolEntries(): SitemapEntry[] {
  const tools = getAllToolConfigs();
  const toolPages = tools.map(tool => ({
    url: `${SITE_CONFIG.url}/tools/${tool.id}`,
    lastModified: tool.updatedAt ?? tool.publishedAt,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  const hasLottoTool = tools.some(tool => tool.id === 'lotto');
  if (!hasLottoTool) {
    return toolPages;
  }

  const lottoSubPages: SitemapEntry[] = [
    {
      url: `${SITE_CONFIG.url}/tools/lotto/stats`,
      changeFrequency: 'weekly',
      priority: 0.75,
    },
  ];

  return [...toolPages, ...lottoSubPages];
}

/**
 * 전체 사이트맵 엔트리 생성
 */
export function collectSitemapEntries(): SitemapEntry[] {
  return [
    ...collectStaticPageEntries(),
    ...collectBlogCategoryEntries(), // Blog 카테고리
    ...collectBlogPaginationEntries(), // Blog 목록 페이지네이션
    ...collectBlogPostEntries(), // Blog 포스트
    ...collectToolEntries(), // Tools (자동 추가)
  ];
}
