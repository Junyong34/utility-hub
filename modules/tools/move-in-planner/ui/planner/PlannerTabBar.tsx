import Link from 'next/link';

import { cn } from '@/shared/ui/class-names';
import { PLANNER_TABS, type PlannerNavItem } from './navigation';

export interface PlannerTabBarProps {
  activeId: PlannerNavItem['id'];
  badges?: Partial<Record<PlannerNavItem['id'], number>>;
}

/**
 * 플래너 전용 모바일 하단 플로팅 탭바 (양끝 라운드 필 형태).
 * 사이트 전역 `BottomNav`와 구분되도록 따뜻한 `surface-cream` 워크스페이스 필,
 * 은은한 오렌지 틴트 테두리, 떠 있는 `canvas` 세그먼트 활성 칩을 사용한다.
 */
export function PlannerTabBar({ activeId, badges = {} }: PlannerTabBarProps) {
  return (
    <nav
      aria-label="플래너 메뉴"
      data-planner-tabbar
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:hidden print:hidden"
    >
      <ul className="pointer-events-auto mx-auto grid max-w-md grid-cols-5 items-center rounded-full border border-primary/25 bg-surface-cream/95 p-1.5 shadow-[0_14px_34px_-14px_rgba(33,23,18,0.22),0_2px_8px_-2px_rgba(255,106,0,0.08)] backdrop-blur-xl supports-backdrop-filter:bg-surface-cream/88 dark:border-primary/30">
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
                  'relative flex h-[50px] touch-manipulation select-none flex-col items-center justify-center gap-1 rounded-full text-[0.6875rem] leading-none transition-[color,background-color,box-shadow,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 motion-safe:active:scale-[0.96]',
                  active
                    ? 'bg-canvas font-semibold text-primary-deep shadow-subtle ring-1 ring-hairline/90 dark:bg-canvas/95 dark:text-primary'
                    : 'font-medium text-muted-foreground hover:text-foreground'
                )}
              >
                <span className="relative">
                  <Icon
                    aria-hidden="true"
                    className={cn(
                      'size-[19px]',
                      active && 'text-primary stroke-[2.2]'
                    )}
                  />
                  {badge > 0 ? (
                    <span className="absolute -top-1.5 -right-2.5 min-w-4 rounded-full bg-primary-action px-1 text-center text-[0.625rem] leading-4 font-semibold text-on-primary-action">
                      {badge}
                      <span className="sr-only">건</span>
                    </span>
                  ) : null}
                </span>
                <span>{tab.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
