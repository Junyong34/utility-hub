import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { JANGBOL_PATHS, buildJangbolUrl } from '@/shared/domain/jangbol';
import { pageContainerClassName } from '@/shared/ui/page-container';
import { Logo } from './logo';
import { FOOTER_ITEMS } from './nav-config';

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-beige-deep/55 bg-canvas">
      <div
        className={pageContainerClassName(
          'wide',
          'flex flex-col gap-7 pt-7 pb-[calc(6rem+env(safe-area-inset-bottom))] md:flex-row md:items-center md:justify-between md:py-7'
        )}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-7">
          <Logo />
          <p className="max-w-[25rem] text-xs leading-5 text-slate">
            집 살 때 드는 돈과 할 일을 순서대로. 면적·비용 계산, 주택담보대출
            금리 정보, 잔금·이사 준비를 한곳에서.
          </p>
        </div>

        <nav
          aria-label="푸터 링크"
          className="flex flex-wrap gap-x-8 gap-y-3 text-xs font-medium text-slate"
        >
          {FOOTER_ITEMS.map(item => (
            <Link
              key={item.href}
              href={item.href}
              className="transition-colors hover:text-foreground"
            >
              {item.name}
            </Link>
          ))}
          <a
            href={buildJangbolUrl({
              path: JANGBOL_PATHS.home,
              campaign: 'sister_service',
              content: 'footer',
            })}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
          >
            <span>장볼날</span>
            <ExternalLink aria-hidden="true" className="size-3" />
          </a>
        </nav>

        <p className="text-xs text-slate">
          © {year} Zento. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
