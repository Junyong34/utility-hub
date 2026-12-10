import Link from 'next/link';

import { cn } from '@/shared/ui/class-names';
import {
  PLANNER_PRINT_ITEM,
  PLANNER_TABS,
  type PlannerNavItem,
} from './navigation';

export interface PlannerSideMenuProps {
  activeId: PlannerNavItem['id'];
}

/** PC 화면의 플래너 왼쪽 세로 메뉴 (5개 탭 + 인쇄) */
export function PlannerSideMenu({ activeId }: PlannerSideMenuProps) {
  const items = [...PLANNER_TABS, PLANNER_PRINT_ITEM];

  return (
    <nav
      aria-label="플래너 메뉴"
      className="sticky top-28 hidden w-48 shrink-0 self-start md:block print:hidden"
    >
      <ul className="flex flex-col gap-1">
        {items.map((item, index) => {
          const active = item.id === activeId;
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
                  className={cn('size-4', active && 'text-primary')}
                />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
