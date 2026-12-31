'use client';

import { usePathname } from 'next/navigation';
import { NAV_ITEMS } from './nav-config';
import { NavItemLink } from './nav-item-link';
import { NavLinkPending } from './nav-link-pending';
import {
  findActiveNavHref,
  hasInlineSiteControls,
  hasOwnTabBar,
} from '@/shared/domain/app-shell-routes';
import { cn } from '@/shared/ui/class-names';

/**
 * Zento 사이트 전역 모바일 하단 플로팅 탭바 (양끝 라운드 필 형태).
 * 플래너 탭바(`PlannerTabBar`)와 같은 플로팅 필 구조에 맞추되,
 * 밝은 `canvas` 표면 + 오렌지 틴트 활성 캡슐(`bg-primary/12`)로 사이트 탐색 모드를 구분한다.
 *
 * 계산 화면과 매수 과정에서는 입력칸과 계산기 버튼을 가리지 않도록 띄우지 않고 푸터 끝에 둔다.
 * 아파트 탐색의 단지 상세에서는 계산 막대와 겹치지 않도록 숨긴다(`globals.css`의 `data-apartment-detail`).
 */
export function BottomNav() {
  const pathname = usePathname();
  const isHome = pathname === '/';
  const activeHref = findActiveNavHref(
    pathname,
    NAV_ITEMS.map(item => item.href)
  );
  const isStandaloneLayout = NAV_ITEMS.some(
    item => item.hasStandaloneLayout && item.href === activeHref
  );

  // 플래너처럼 자체 탭바를 그리는 경로에서는 사이트 하단 메뉴를 숨긴다.
  if (hasOwnTabBar(pathname)) return null;

  return (
    <nav
      aria-label="주 메뉴"
      data-site-bottom-nav
      data-home-nav={isHome ? 'true' : undefined}
      className={cn(
        'pointer-events-none px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:hidden print:hidden',
        hasInlineSiteControls(pathname)
          ? // 푸터가 메뉴 자리로 비워 둔 아래 여백에 겹쳐 놓는다.
            'relative -mt-[calc(4.75rem+env(safe-area-inset-bottom))]'
          : 'fixed inset-x-0 bottom-0 z-50'
      )}
    >
      <ul className="pointer-events-auto mx-auto grid max-w-md grid-cols-5 items-center rounded-full border border-beige-deep/60 bg-canvas/90 p-1.5 shadow-[0_14px_34px_-14px_rgba(33,23,18,0.22),0_2px_8px_-2px_rgba(33,23,18,0.08)] backdrop-blur-xl supports-backdrop-filter:bg-canvas/82 dark:border-hairline dark:bg-card/90">
        {NAV_ITEMS.map(item => {
          const Icon = item.icon!;
          const isActive = item.href === activeHref;

          return (
            <li key={item.href}>
              <NavItemLink
                item={item}
                fromStandaloneLayout={isStandaloneLayout}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative flex h-[50px] touch-manipulation select-none flex-col items-center justify-center gap-1 rounded-full text-[0.6875rem] leading-none transition-[color,background-color,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 motion-safe:active:scale-[0.96]',
                  isActive
                    ? 'bg-primary/12 font-semibold text-foreground dark:bg-primary/18'
                    : 'font-medium text-muted-foreground hover:text-foreground'
                )}
              >
                <NavLinkPending className="inset-0 rounded-full bg-primary/10" />
                <Icon
                  aria-hidden="true"
                  className={cn(
                    'relative z-10 size-[19px]',
                    isActive && 'text-primary-text stroke-[2.2]'
                  )}
                />
                <span className="relative z-10">
                  {item.shortName ?? item.name}
                </span>
              </NavItemLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
