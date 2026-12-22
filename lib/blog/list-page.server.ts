import { notFound } from 'next/navigation';
import { buildBlogPaginationHref, queryBlogPostsPage } from './pagination';
import type { BlogPostSummary, PostsPageResponse } from './types';

export type BlogListSearchParams = Record<
  string,
  string | string[] | undefined
>;

/**
 * 블로그 목록 페이지의 `page` 쿼리를 검증하고 현재 페이지 데이터를 반환합니다.
 *
 * `?page=1` 영구 리디렉션은 Netlify 서버리스 프록시의 쿼리 재부착 루프를 피하기 위해
 * 루트 `proxy.ts` 한 곳에서만 처리합니다.
 */
export function resolveBlogListPage({
  posts,
  searchParams,
  categorySlug,
}: {
  posts: BlogPostSummary[];
  searchParams: BlogListSearchParams;
  categorySlug?: string;
}): { initialPage: PostsPageResponse; canonicalPath: string } {
  const { page: rawPage } = searchParams;
  const pageText = rawPage ?? '1';

  if (typeof pageText !== 'string') {
    notFound();
  }

  const page = Number(pageText);
  if (!Number.isSafeInteger(page) || page < 1 || String(page) !== pageText) {
    notFound();
  }

  const initialPage = queryBlogPostsPage(posts, { page });
  if (page > initialPage.totalPages) {
    notFound();
  }

  const canonicalPath = buildBlogPaginationHref({ categorySlug, page });

  return { initialPage, canonicalPath };
}
