import Link from 'next/link';
import { ArrowRightIcon, ArrowUpRightIcon } from 'lucide-react';

import { Badge } from '@/shared/ui/badge';
import { cn } from '@/shared/ui/class-names';

import type { ToolGroupWithTools } from '../domain/catalog.ts';
import { getToolIcon } from './tool-icons.ts';

export interface ToolGroupCardsProps {
  group: ToolGroupWithTools | null;
  headingId?: string;
  className?: string;
  extraChip?: {
    href: string;
    label: string;
  } | null;
}

/** 허브 페이지(/home-buying, /mortgage-rates, /moving)에서 그룹별 도구 카드를 렌더링한다. */
export function ToolGroupCards({
  group,
  headingId,
  className,
  extraChip,
}: ToolGroupCardsProps) {
  if (!group || group.tools.length === 0) {
    return null;
  }

  const resolvedHeadingId = headingId ?? `tool-group-${group.id}-title`;
  const gridColumnsClass =
    group.tools.length === 4
      ? 'sm:grid-cols-2'
      : 'sm:grid-cols-2 lg:grid-cols-3';

  return (
    <section
      aria-labelledby={resolvedHeadingId}
      className={cn(
        'space-y-4 rounded-2xl border border-hairline-soft bg-surface/60 p-5 sm:p-6',
        className
      )}
    >
      <div className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2
              id={resolvedHeadingId}
              className="text-lg font-bold text-foreground"
            >
              {group.name} 계산기
            </h2>
            <Badge
              variant="outline"
              className="border-hairline bg-cream-soft text-xs font-semibold text-foreground"
            >
              {group.tools.length}개
            </Badge>
          </div>
          <Link
            href={`/tools#group-${group.id}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary-deep hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none dark:text-primary"
          >
            전체 도구 보기
            <ArrowRightIcon aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
        <p className="text-sm text-muted-foreground">{group.description}</p>
      </div>

      <ul className={cn('grid gap-3.5', gridColumnsClass)}>
        {group.tools.map(tool => {
          const Icon = getToolIcon(tool.iconName);

          return (
            <li key={tool.id}>
              <Link
                href={tool.href}
                className="group flex h-full items-start gap-3.5 rounded-lg border border-hairline-soft bg-card p-4 text-card-foreground shadow-subtle transition-[border-color,background-color,box-shadow] duration-200 hover:border-primary/45 hover:bg-cream-soft/40 hover:shadow-card focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none motion-reduce:transition-none"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-cream-soft text-primary-deep transition-colors group-hover:bg-cream dark:bg-cream/40 dark:text-primary">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <span className="min-w-0 flex-1 space-y-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate text-sm font-semibold text-foreground transition-colors group-hover:text-primary-deep dark:group-hover:text-primary">
                        {tool.name}
                      </span>
                      {tool.badge ? (
                        <Badge
                          variant="outline"
                          className="h-4 min-h-0 shrink-0 rounded-[4px] border-hairline bg-cream-soft px-1.5 py-0 text-[10px] font-semibold leading-none text-foreground"
                        >
                          {tool.badge}
                        </Badge>
                      ) : null}
                    </span>
                    <ArrowUpRightIcon
                      aria-hidden="true"
                      className="size-4 shrink-0 text-muted-foreground/70 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary-deep dark:group-hover:text-primary"
                    />
                  </span>
                  <span className="line-clamp-2 block text-xs leading-relaxed text-muted-foreground break-keep">
                    {tool.description}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      {extraChip ? (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Link
            href={extraChip.href}
            className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/45 hover:bg-cream-soft hover:text-primary-deep focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none dark:hover:text-primary"
          >
            {extraChip.label}
            <ArrowRightIcon aria-hidden="true" className="size-3" />
          </Link>
        </div>
      ) : null}
    </section>
  );
}
