/**
 * 자체 하단 탭바를 그리는 경로 목록.
 * 이 경로에서는 사이트 하단 메뉴와 떠 있는 공유 버튼을 렌더링하지 않는다
 * (두 층의 하단 내비게이션 금지).
 */
export const OWN_TAB_BAR_ROUTE_PREFIXES = ['/tools/move-in-planner'] as const;

export function hasOwnTabBar(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return OWN_TAB_BAR_ROUTE_PREFIXES.some(
    prefix => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/**
 * 자체 화면 헤더(뒤로가기·제목·메뉴)를 그리는 경로인지 판단한다.
 * 이 경로에서는 모바일에서 사이트 상단 로고 헤더를 숨긴다. PC에서는 그대로 보인다.
 */
export function hasOwnMobileHeader(
  pathname: string | null | undefined
): boolean {
  return hasOwnTabBar(pathname);
}

/**
 * 현재 경로가 네비게이션 항목(href)에 속하는지 판단한다.
 * 홈(`/`)은 정확히 일치할 때만 활성화해 모든 경로에서 켜지지 않게 한다.
 */
export function isNavRouteActive(
  pathname: string | null | undefined,
  href: string
): boolean {
  if (!pathname) return false;
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * 메뉴 주소가 겹칠 때 현재 경로와 가장 가까운 항목 하나만 고른다.
 * 예: `/home-buying/apartments`에서는 `/home-buying`을 켜지 않는다.
 */
export function findActiveNavHref(
  pathname: string | null | undefined,
  hrefs: readonly string[]
): string | null {
  return hrefs
    .filter(href => isNavRouteActive(pathname, href))
    .reduce<
      string | null
    >((best, href) => (best && best.length >= href.length ? best : href), null);
}

/** 도구 전환과 공유 메뉴를 본문 위쪽에 함께 두는 계산 화면인지 판단한다. */
export function hasCalculatorToolbar(
  pathname: string | null | undefined
): boolean {
  return /^\/tools\/[^/]+-(calculator|eligibility|checker)\/?$/.test(
    pathname ?? ''
  );
}

/**
 * 공유 메뉴를 본문 위쪽에, 사이트 하단 메뉴를 푸터 끝에 두는 화면인지 판단한다.
 * 화면 아래쪽에 입력칸이나 계산기 버튼이 오는 곳에서 떠 있는 버튼이 가리지 않게 한다.
 */
export function hasInlineSiteControls(
  pathname: string | null | undefined
): boolean {
  return (
    hasCalculatorToolbar(pathname) ||
    /^\/home-buying\/guide\/?$/.test(pathname ?? '')
  );
}
