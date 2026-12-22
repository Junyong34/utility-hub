import { PUBLISHED_BLOG_CATEGORY_SLUG_SET } from './categories.ts';

/**
 * 블로그 목록 첫 페이지(`?page=1`)를 대표 URL로 정규화할 리디렉션 대상 경로(+쿼리)를 계산합니다.
 *
 * - 대상 경로: `/blog` 또는 공개 카테고리 `/blog/<category>`
 * - 조건: `page` 쿼리가 정확히 1개이고 값이 `'1'`일 때만 리디렉션합니다.
 * - 반복 `page`(`page=1&page=2`), 비정규 값(`page=01`, `page=1x`), 미등록 카테고리는
 *   `null`을 반환해 페이지 라우트에서 기존 404 처리가 유지되도록 합니다.
 * - `page` 외 나머지 파라미터(중복 키 포함)는 순서를 보존해 그대로 유지합니다.
 */
export function resolveBlogFirstPageRedirect(
  pathname: string,
  searchParams: URLSearchParams,
  validCategorySlugs: ReadonlySet<string> = PUBLISHED_BLOG_CATEGORY_SLUG_SET
): string | null {
  if (!isCanonicalBlogListPath(pathname, validCategorySlugs)) {
    return null;
  }

  const pageValues = searchParams.getAll('page');
  if (pageValues.length !== 1 || pageValues[0] !== '1') {
    return null;
  }

  const nextParams = new URLSearchParams();
  for (const [key, value] of searchParams.entries()) {
    if (key !== 'page') {
      nextParams.append(key, value);
    }
  }

  const queryString = nextParams.toString();
  return queryString ? `${pathname}?${queryString}` : pathname;
}

function isCanonicalBlogListPath(
  pathname: string,
  validCategorySlugs: ReadonlySet<string>
): boolean {
  if (pathname === '/blog') {
    return true;
  }

  if (!pathname.startsWith('/blog/')) {
    return false;
  }

  const rest = pathname.slice('/blog/'.length);
  if (!rest || rest.includes('/')) {
    return false;
  }

  return validCategorySlugs.has(rest);
}
