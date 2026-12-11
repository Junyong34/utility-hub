import Link from 'next/link';
import { ArrowRightIcon, ArrowUpRightIcon } from 'lucide-react';

import { getToolIcon } from '@/modules/tools/catalog/ui';
import { Badge } from '@/shared/ui/badge';

import type { HomeStageToolGroup } from '../domain/home-content.ts';

export interface StageToolsSectionProps {
  groups: readonly HomeStageToolGroup[];
}

/** 홈 "단계별 대표 도구" (부동산 계산기 그룹 1~3, 그룹마다 최대 2개) */
export function StageToolsSection({ groups }: StageToolsSectionProps) {
  if (groups.length === 0) return null;

  return (
    <section aria-labelledby="stage-tools-title" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h2
            id="stage-tools-title"
            className="text-xl font-bold tracking-tight text-foreground"
          >
            단계별 대표 도구
          </h2>
          <p className="text-sm text-muted-foreground">
            매매 비용·대출·잔금 단계마다 가장 자주 쓰는 계산기만 2개씩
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

      <div className="grid gap-4 lg:grid-cols-3">
        {groups.map(group => (
          <div
            key={group.id}
            data-testid={`stage-tool-group-${group.id}`}
            className="flex flex-col justify-between gap-3 rounded-2xl border border-hairline-soft bg-surface/60 p-4 shadow-subtle sm:p-5"
          >
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-foreground">
                    {group.name}
                  </h3>
                  {group.hubHref && group.hubLabel ? (
                    <Link
                      href={group.hubHref}
                      className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary-deep hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none dark:text-primary"
                    >
                      {group.hubLabel}
                      <ArrowRightIcon aria-hidden="true" className="size-3" />
                    </Link>
                  ) : null}
                </div>
                <p className="text-xs text-muted-foreground break-keep">
                  {group.description}
                </p>
              </div>

              <ul className="space-y-2.5">
                {group.tools.map(tool => {
                  const Icon = getToolIcon(tool.iconName);

                  return (
                    <li key={tool.id}>
                      <Link
                        href={tool.href}
                        className="group flex items-start gap-3 rounded-xl border border-hairline-soft bg-card p-3.5 text-card-foreground shadow-subtle transition-[border-color,background-color,box-shadow] duration-200 hover:border-primary/45 hover:bg-cream-soft/40 hover:shadow-card focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none motion-reduce:transition-none"
                      >
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-cream-soft text-primary-deep transition-colors group-hover:bg-cream dark:bg-cream/40 dark:text-primary">
                          <Icon aria-hidden="true" className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1 space-y-0.5">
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
                              className="size-3.5 shrink-0 text-muted-foreground/70 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary-deep dark:group-hover:text-primary"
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
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
