import Link from 'next/link';
import { ArrowRightIcon, ChevronRightIcon } from 'lucide-react';

import type { HomeGuideItem } from '../domain/home-content.ts';

/** 홈 "읽어볼 가이드" */
export function HomeGuidesSection({ guides }: { guides: HomeGuideItem[] }) {
  if (guides.length === 0) return null;

  return (
    <section
      aria-labelledby="home-guides-title"
      className="flex h-full flex-col space-y-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="space-y-1">
          <h2
            id="home-guides-title"
            className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
          >
            읽어볼 가이드
          </h2>
        </div>
        <Link
          href="/blog"
          className="group inline-flex items-center gap-1 text-sm font-semibold text-primary-text hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          블로그
          <ArrowRightIcon
            aria-hidden="true"
            className="size-4 transition-transform group-hover:translate-x-0.5"
          />
        </Link>
      </div>

      <ul className="flex-1 divide-y divide-hairline-soft overflow-hidden rounded-2xl border border-hairline-soft bg-card shadow-subtle">
        {guides.map((guide, index) => (
          <li key={guide.href}>
            <Link
              href={guide.href}
              className="group flex items-center gap-3.5 px-4 py-4 transition-colors hover:bg-surface/70 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none sm:px-5"
            >
              {guide.label ? (
                <span className="w-16 shrink-0 text-xs font-bold text-primary-text">
                  {guide.label}
                </span>
              ) : (
                <span
                  aria-hidden="true"
                  className="font-mono text-xs font-semibold text-muted-foreground/80 tabular-nums"
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
              )}
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-sm leading-snug font-semibold text-foreground break-keep transition-colors group-hover:text-primary-text sm:text-[15px]">
                  {guide.title}
                </span>
                {guide.description ? (
                  <span className="line-clamp-1 text-xs text-muted-foreground">
                    {guide.description}
                  </span>
                ) : null}
              </span>
              <ChevronRightIcon
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary-text"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
