import { notFound, permanentRedirect } from 'next/navigation';
import { buildBlogPaginationHref, queryBlogPostsPage } from './pagination';
import type { BlogPostSummary, PostsPageResponse } from './types';

export type BlogListSearchParams = Record<
  string,
  string | string[] | undefined
>;

export function resolveBlogListPage({
  posts,
  searchParams,
  categorySlug,
}: {
  posts: BlogPostSummary[];
  searchParams: BlogListSearchParams;
  categorySlug?: string;
}): { initialPage: PostsPageResponse; canonicalPath: string } {
  const { page: rawPage, ...otherParams } = searchParams;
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

  if (rawPage === '1') {
    const query = new URLSearchParams();
    for (const [key, rawValue] of Object.entries(otherParams)) {
      const values = Array.isArray(rawValue) ? rawValue : [rawValue];
      for (const value of values) {
        if (value !== undefined) {
          query.append(key, value);
        }
      }
    }

    const queryString = query.toString();
    permanentRedirect(
      queryString ? `${canonicalPath}?${queryString}` : canonicalPath
    );
  }

  return { initialPage, canonicalPath };
}
