'use client';

import { Fragment } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowDownIcon } from 'lucide-react';
import {
  hasOwnMobileHeader,
  hasInlineSiteControls,
  findActiveNavHref,
} from '@/shared/domain/app-shell-routes';
import { cn } from '@/shared/ui/class-names';
import { Logo } from './logo';
import { NAV_ITEMS } from './nav-config';
import { NavItemLink } from './nav-item-link';
import { NavLinkPending } from './nav-link-pending';

export function DesktopNav() {
  const pathname = usePathname();
  const isHome = pathname === '/';
  const activeHref = findActiveNavHref(
    pathname,
    NAV_ITEMS.map(item => item.href)
  );

  const handleJumpToTools = () => {
    const target = document.getElementById('home-section-tools');
    if (!target) return;
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    target.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    });
    target.focus({ preventScroll: true });
  };

  return (
    <header
      className={cn(
        'inset-x-0 top-0 z-50 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] md:fixed md:top-4 md:pt-0',
        isHome && 'max-md:bg-cream-soft',
        hasInlineSiteControls(pathname) ? 'relative' : 'sticky',
        // 플래너처럼 자체 헤더가 있는 경로에서는 모바일 로고 헤더를 숨긴다.
        hasOwnMobileHeader(pathname) && 'hidden md:block'
      )}
    >
      <div
        className={cn(
          'flex h-14 max-w-[67rem] items-center rounded-full border border-beige-deep/50 bg-canvas/82 px-5 shadow-[0_18px_42px_-36px_rgba(61,48,39,0.34)] backdrop-blur-lg md:mx-auto md:h-16 md:w-auto md:justify-between md:px-8',
          isHome ? 'w-full justify-between' : 'me-auto w-fit justify-start'
        )}
      >
        <Link href="/" aria-label="Zento 홈" className="flex">
          <Logo className="md:text-2xl" />
        </Link>

        <nav className="hidden items-center gap-8 text-sm font-medium md:flex">
          {NAV_ITEMS.map(item => {
            const isActive = item.href === activeHref;

            return (
              <Fragment key={item.href}>
                {item.isSecondary ? (
                  <span
                    aria-hidden="true"
                    className="h-5 w-px bg-hairline-strong"
                  />
                ) : null}
                <NavItemLink
                  item={item}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'relative flex h-16 items-center text-slate transition-colors hover:text-foreground',
                    isActive && 'font-semibold text-foreground'
                  )}
                >
                  {item.name}
                  {isActive ? (
                    <span className="absolute right-0 bottom-3 left-0 h-0.5 rounded-full bg-primary" />
                  ) : null}
                  <NavLinkPending className="right-0 bottom-3 left-0 h-0.5 rounded-full bg-primary/50" />
                </NavItemLink>
              </Fragment>
            );
          })}
        </nav>

        {isHome ? (
          <button
            type="button"
            onClick={handleJumpToTools}
            className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-full border border-hairline bg-cream-soft/80 px-3 text-xs font-semibold text-primary-text transition-colors hover:border-primary/40 hover:bg-cream focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none sm:text-sm"
          >
            도구 모아보기
            <ArrowDownIcon aria-hidden="true" className="size-3.5" />
          </button>
        ) : (
          <span className="hidden w-[110px] md:block" aria-hidden="true" />
        )}
      </div>
    </header>
  );
}
