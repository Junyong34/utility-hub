import Link from 'next/link';

import { cn } from '@/shared/ui/class-names';
import { PLANNER_TABS, type PlannerNavItem } from './navigation';

export interface PlannerTabBarProps {
  activeId: PlannerNavItem['id'];
  badges?: Partial<Record<PlannerNavItem['id'], number>>;
}

/**
 * 플래너 전용 모바일 하단 탭바 (C안: 화면 폭 전체를 쓰는 바).
 * 떠 있는 알약형으로 바꿀 때는 이 컴포넌트의 바깥 래퍼 클래스만 고친다.
 */
export function PlannerTabBar({ activeId, badges = {} }: PlannerTabBarProps) {
  return (
    <nav
      aria-label="플래너 메뉴"
      data-planner-tabbar
      className="fixed inset-x-0 bottom-0 z-50 border-t border-hairline bg-canvas/95 pb-[env(safe-area-inset-bottom)] backdrop-blur supports-backdrop-filter:bg-canvas/85 md:hidden print:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {PLANNER_TABS.map(tab => {
          const active = tab.id === activeId;
          const badge = badges[tab.id] ?? 0;
          const Icon = tab.icon;

          return (
            <li key={tab.id}>
              <Link
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex h-16 flex-col items-center justify-center gap-1 text-[0.72rem] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60',
                  active
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <span className="relative">
                  <Icon aria-hidden="true" className="size-5" />
                  {badge > 0 ? (
                    <span className="absolute -top-1.5 -right-2.5 min-w-4 rounded-full bg-primary px-1 text-center text-[0.625rem] leading-4 font-semibold text-primary-foreground">
                      {badge}
                      <span className="sr-only">건</span>
                    </span>
                  ) : null}
                </span>
                {tab.label}
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 h-0.5 w-8 rounded-full bg-primary"
                  />
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
