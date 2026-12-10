import Link from 'next/link';
import { ChevronRightIcon } from 'lucide-react';

import type { HomeGuideItem } from '../domain/home-content.ts';

/** 홈 "읽어볼 가이드" */
export function HomeGuidesSection({ guides }: { guides: HomeGuideItem[] }) {
  if (guides.length === 0) return null;

  return (
    <section aria-labelledby="home-guides-title" className="space-y-3">
      <h2 id="home-guides-title" className="text-lg font-bold">
        읽어볼 가이드
      </h2>
      <ul className="divide-y divide-hairline-soft rounded-lg border border-hairline-soft bg-card">
        {guides.map(guide => (
          <li key={guide.href}>
            <Link
              href={guide.href}
              className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-sm leading-snug font-semibold">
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
                className="size-4 shrink-0 text-muted-foreground"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
