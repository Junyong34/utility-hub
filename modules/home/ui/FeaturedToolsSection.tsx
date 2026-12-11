import Link from 'next/link';
import { ArrowRightIcon, ArrowUpRightIcon } from 'lucide-react';

import { getToolIcon } from '@/modules/tools/catalog/ui';

export interface HomeFeaturedTool {
  id: string;
  name: string;
  href: string;
  iconName: string;
  hint: string;
}

/** 홈 "자주 쓰는 계산기" (도구 카탈로그 항목) */
export function FeaturedToolsSection({ tools }: { tools: HomeFeaturedTool[] }) {
  if (tools.length === 0) return null;

  return (
    <section aria-labelledby="featured-tools-title" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h2
            id="featured-tools-title"
            className="text-xl font-bold tracking-tight text-foreground"
          >
            자주 쓰는 계산기
          </h2>
          <p className="text-sm text-muted-foreground">
            매물 검토와 자금 계획을 세울 때 가장 많이 열어보는 도구만
            모았습니다.
          </p>
        </div>

        <Link
          href="/tools"
          className="group inline-flex items-center gap-1 text-sm font-semibold text-primary-deep hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none dark:text-primary"
        >
          전체 도구 보기
          <ArrowRightIcon
            aria-hidden="true"
            className="size-4 transition-transform group-hover:translate-x-0.5"
          />
        </Link>
      </div>

      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {tools.map(tool => {
          const Icon = getToolIcon(tool.iconName);

          return (
            <li key={tool.id}>
              <Link
                href={tool.href}
                className="group flex h-full flex-col justify-between gap-4 rounded-xl border border-hairline-soft bg-card p-4 shadow-subtle transition-[border-color,background-color,box-shadow] duration-200 hover:border-primary/45 hover:bg-surface/60 hover:shadow-card focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none motion-reduce:transition-none sm:p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="flex size-10 items-center justify-center rounded-lg bg-cream-soft text-primary-deep transition-colors group-hover:bg-cream dark:bg-cream/40 dark:text-primary">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <ArrowUpRightIcon
                    aria-hidden="true"
                    className="size-4 text-muted-foreground/70 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary-deep dark:group-hover:text-primary"
                  />
                </div>
                <div className="space-y-1">
                  <span className="block text-sm leading-snug font-semibold text-foreground break-keep sm:text-[15px]">
                    {tool.name}
                  </span>
                  <span className="block text-xs text-muted-foreground break-keep">
                    {tool.hint}
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
