import Link from 'next/link';

import { cn } from '@/shared/ui/class-names';
import {
  PLANNER_PRINT_ITEM,
  PLANNER_TABS,
  type PlannerNavItem,
} from './navigation';

export interface PlannerSideMenuProps {
  activeId: PlannerNavItem['id'];
  /** 입력된 동·호 (있으면 사이드바 헤더에 표시) */
  unitLabel?: string;
  /** 탭별 건수 배지 (예: 이번 주 일정 건수) */
  badges?: Partial<Record<PlannerNavItem['id'], number>>;
}

/** PC 화면의 플래너 왼쪽 세로 메뉴 (타이틀 + 5개 탭 + 인쇄) */
export function PlannerSideMenu({
  activeId,
  unitLabel,
  badges = {},
}: PlannerSideMenuProps) {
  const items = [...PLANNER_TABS, PLANNER_PRINT_ITEM];
  const subtitle = unitLabel?.trim() || '이 기기에 자동 저장';

  return (
    <nav
      aria-label="플래너 메뉴"
      className="sticky top-24 hidden w-48 shrink-0 self-start md:block xl:top-28 print:hidden"
    >
      <div className="mb-3 border-b border-hairline-soft px-3 pb-3">
        <p className="text-sm font-bold tracking-tight text-foreground">
          입주·이사 플래너
        </p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {subtitle}
        </p>
      </div>
      <ul className="flex flex-col gap-1">
        {items.map((item, index) => {
          const active = item.id === activeId;
          const badge = badges[item.id] ?? 0;
          const Icon = item.icon;

          return (
            <li
              key={item.id}
              className={cn(
                index === items.length - 1 &&
                  'mt-3 border-t border-hairline pt-3'
              )}
            >
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60',
                  active
                    ? 'bg-cream text-foreground'
                    : 'text-muted-foreground hover:bg-surface hover:text-foreground'
                )}
              >
                <Icon
                  aria-hidden="true"
                  className={cn(
                    'size-4 shrink-0',
                    active && 'text-primary-text'
                  )}
                />
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {badge > 0 ? (
                  <span
                    className={cn(
                      'inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[0.7rem] leading-none font-semibold tabular-nums',
                      active
                        ? 'bg-canvas text-foreground'
                        : 'bg-cream-deeper text-foreground'
                    )}
                  >
                    {badge}
                    <span className="sr-only">건</span>
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
