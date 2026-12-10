import {
  CalendarDaysIcon,
  LayoutDashboardIcon,
  ListChecksIcon,
  PrinterIcon,
  ReceiptTextIcon,
  WalletIcon,
  type LucideIcon,
} from 'lucide-react';

export const PLANNER_BASE_PATH = '/tools/move-in-planner';

export type PlannerTabId =
  | 'overview'
  | 'balance'
  | 'schedule'
  | 'costs'
  | 'todo';

export interface PlannerNavItem {
  id: PlannerTabId | 'print';
  href: string;
  label: string;
  icon: LucideIcon;
}

/** 모바일 하단 탭바·PC 왼쪽 메뉴 공통 항목 (현황·잔금·일정·비용·할 일) */
export const PLANNER_TABS: readonly PlannerNavItem[] = [
  {
    id: 'overview',
    href: PLANNER_BASE_PATH,
    label: '현황',
    icon: LayoutDashboardIcon,
  },
  {
    id: 'balance',
    href: `${PLANNER_BASE_PATH}/balance`,
    label: '잔금',
    icon: WalletIcon,
  },
  {
    id: 'schedule',
    href: `${PLANNER_BASE_PATH}/schedule`,
    label: '일정',
    icon: CalendarDaysIcon,
  },
  {
    id: 'costs',
    href: `${PLANNER_BASE_PATH}/costs`,
    label: '비용',
    icon: ReceiptTextIcon,
  },
  {
    id: 'todo',
    href: `${PLANNER_BASE_PATH}/todo`,
    label: '할 일',
    icon: ListChecksIcon,
  },
];

export const PLANNER_PRINT_ITEM: PlannerNavItem = {
  id: 'print',
  href: `${PLANNER_BASE_PATH}/print`,
  label: '인쇄',
  icon: PrinterIcon,
};

/** 플래너 헤더에 보여줄 화면 제목 */
export const PLANNER_SCREEN_TITLES: Record<PlannerNavItem['id'], string> = {
  overview: '입주·이사 플래너',
  balance: '잔금',
  schedule: '일정',
  costs: '부대비용',
  todo: '할 일',
  print: '인쇄',
};

/** 현재 경로에 해당하는 메뉴 id */
export function resolvePlannerNavId(pathname: string): PlannerNavItem['id'] {
  const match = [...PLANNER_TABS, PLANNER_PRINT_ITEM]
    .filter(item => item.id !== 'overview')
    .find(
      item => pathname === item.href || pathname.startsWith(`${item.href}/`)
    );

  return match?.id ?? 'overview';
}
