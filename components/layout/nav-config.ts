import {
  BookOpenIcon,
  KeyRoundIcon,
  PercentIcon,
  TruckIcon,
  WrenchIcon,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  name: string;
  href: string;
  icon?: LucideIcon;
}

/**
 * 주 네비게이션 — Header & BottomNav
 * 순서: 매매 → 금리 → 이사 → 도구 → 블로그 (홈은 로고로 이동)
 */
export const NAV_ITEMS: NavItem[] = [
  { name: '매매', href: '/home-buying', icon: KeyRoundIcon },
  { name: '금리', href: '/mortgage-rates', icon: PercentIcon },
  { name: '이사', href: '/moving', icon: TruckIcon },
  { name: '도구', href: '/tools', icon: WrenchIcon },
  { name: '블로그', href: '/blog', icon: BookOpenIcon },
];

/**
 * 푸터 링크 — 주제 허브 밖의 보조 페이지
 * 혜택(/benefits)은 출시 주제가 아니어서 주 네비게이션에서 빼고 푸터에서만 연결한다.
 */
export const FOOTER_ITEMS: NavItem[] = [
  { name: '도구', href: '/tools' },
  { name: '블로그', href: '/blog' },
  { name: '혜택', href: '/benefits' },
  { name: '서비스 소개', href: '/about' },
  { name: '자주 묻는 질문', href: '/faq' },
];
