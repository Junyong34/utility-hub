'use client';

import { Fragment } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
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
  const activeHref = findActiveNavHref(
    pathname,
    NAV_ITEMS.map(item => item.href)
  );

  return (
    <header
      className={cn(
        'inset-x-0 top-0 z-50 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] md:fixed md:top-4 md:pt-0',
        hasInlineSiteControls(pathname) ? 'relative' : 'sticky',
        // 플래너처럼 자체 헤더가 있는 경로에서는 모바일 로고 헤더를 숨긴다.
        hasOwnMobileHeader(pathname) && 'hidden md:block'
      )}
    >
      <div className="me-auto flex h-14 w-fit max-w-[67rem] items-center justify-start rounded-full border border-beige-deep/50 bg-canvas/82 px-5 shadow-[0_18px_42px_-36px_rgba(61,48,39,0.34)] backdrop-blur-lg md:mx-auto md:h-16 md:w-auto md:justify-between md:px-8">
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

        <span className="hidden w-[110px] md:block" aria-hidden="true" />
      </div>
    </header>
  );
}
