import type { ReactNode } from 'react';
import { ArrowDown } from 'lucide-react';

import { cn } from '@/shared/ui/class-names';

export interface SectionJumpNavItem {
  /** 페이지 내 앵커 href (예: '#price') */
  href: string;
  /** 섹션 이름 */
  label: string;
  /** 선택적 보조 설명 (데스크톱에서 1줄로 표시) */
  hint?: string;
  /** 선택적 좌측 아이콘 */
  icon?: ReactNode;
}

export interface SectionJumpNavProps {
  /** 스크린리더용 내비게이션 이름 */
  ariaLabel: string;
  items: readonly SectionJumpNavItem[];
  className?: string;
}

/**
 * 허브 페이지 상단에서 페이지 내 섹션으로 바로 이동하는 인페이지 점프 내비게이션 바.
 * 개별 태그/배지 칩 대신 하나의 통합 레일로 묶어 탐색 위계와 이동 방향성을 분명히 드러낸다.
 */
export function SectionJumpNav({
  ariaLabel,
  items,
  className,
}: SectionJumpNavProps) {
  if (items.length === 0) return null;

  return (
    <nav aria-label={ariaLabel} className={className}>
      <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-hairline bg-hairline-soft shadow-subtle sm:grid-flow-col sm:auto-cols-fr">
        {items.map(item => (
          <li key={item.href} className="min-w-0 bg-canvas dark:bg-surface">
            <a
              href={item.href}
              className={cn(
                'group relative flex h-full min-h-12 items-center justify-between gap-2 px-3.5 py-2.5 text-left transition-[background-color,color] duration-150 ease-out hover:bg-cream-soft/80 focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset dark:hover:bg-cream/15 lg:px-4 lg:py-3',
                'after:pointer-events-none after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary after:opacity-0 after:transition-opacity after:duration-150 hover:after:opacity-100 focus-visible:after:opacity-100'
              )}
            >
              <span className="flex min-w-0 flex-1 items-center gap-2.5 transition-transform duration-150 ease-out motion-safe:group-active:scale-[0.97]">
                {item.icon ? (
                  <span
                    aria-hidden="true"
                    className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-cream-soft text-primary-deep ring-1 ring-hairline ring-inset transition-[background-color,color,box-shadow] duration-150 ease-out group-hover:bg-primary-action group-hover:text-on-primary-action group-hover:ring-primary-action dark:bg-cream/25 dark:text-primary dark:group-hover:bg-primary-action dark:group-hover:text-on-primary-action [&>svg]:size-3.5"
                  >
                    {item.icon}
                  </span>
                ) : null}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm leading-snug font-semibold text-foreground transition-colors duration-150 group-hover:text-primary-deep dark:group-hover:text-primary">
                    {item.label}
                  </span>
                  {item.hint ? (
                    <span className="hidden truncate text-xs leading-tight text-muted-foreground lg:block">
                      {item.hint}
                    </span>
                  ) : null}
                </span>
              </span>
              <ArrowDown
                aria-hidden="true"
                className="size-3.5 shrink-0 text-muted-foreground/75 transition-[transform,color] duration-150 ease-out group-hover:text-primary motion-safe:group-hover:translate-y-0.5"
              />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
