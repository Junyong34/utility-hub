import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { resolveBlogFirstPageRedirect } from '@/lib/blog/redirect-first-page';

/**
 * 블로그 목록 첫 페이지(`?page=1`) 영구 리디렉션을 Edge/Proxy 단일 계층에서 처리합니다.
 *
 * Netlify 서버리스 함수(`permanentRedirect`)에서 쿼리 없는 상대 경로 Location을 반환하면
 * CDN 프록시가 원본 `?page=1` 쿼리를 재부착해 308 무한 루프가 발생하는 문제를 방지합니다.
 */
export function proxy(request: NextRequest) {
  const destination = resolveBlogFirstPageRedirect(
    request.nextUrl.pathname,
    request.nextUrl.searchParams
  );

  if (!destination) {
    return NextResponse.next();
  }

  return NextResponse.redirect(new URL(destination, request.url), 308);
}

export const config = {
  matcher: ['/blog', '/blog/:category'],
};
