import Link from 'next/link';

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
    <section aria-labelledby="featured-tools-title" className="space-y-3">
      <h2 id="featured-tools-title" className="text-lg font-bold">
        자주 쓰는 계산기
      </h2>
      <ul className="grid grid-cols-2 gap-2">
        {tools.map(tool => {
          const Icon = getToolIcon(tool.iconName);

          return (
            <li key={tool.id}>
              <Link
                href={tool.href}
                className="flex h-full flex-col gap-2 rounded-lg border border-hairline-soft bg-card px-3 py-3 transition-colors hover:border-primary/40 hover:bg-surface focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <Icon aria-hidden="true" className="size-5 text-primary" />
                <span className="text-sm leading-snug font-semibold">
                  {tool.name}
                </span>
                <span className="text-xs text-muted-foreground">
                  {tool.hint}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
