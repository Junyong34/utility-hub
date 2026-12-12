import {
  BookOpenIcon,
  Building2Icon,
  PercentIcon,
  TruckIcon,
  WrenchIcon,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  name: string;
  href: string;
  icon?: LucideIcon;
  /**
   * 동적 페이지도 화면 전체를 미리 받는다. 메뉴가 보일 때마다 서버 요청이 생기므로
   * 정적으로 만들 수 없는 페이지에만 쓴다. 생략하면 Next.js 기본 동작을 따른다.
   */
  prefetch?: true;
}

/**
 * 주 네비게이션 — Header & BottomNav
 * 순서: 매매 → 금리 → 이사 → 도구 → 블로그 (홈은 로고로 이동)
 */
export const NAV_ITEMS: NavItem[] = [
  { name: '매매', href: '/home-buying', icon: Building2Icon },
  { name: '금리', href: '/mortgage-rates', icon: PercentIcon },
  { name: '이사', href: '/moving', icon: TruckIcon },
  { name: '도구', href: '/tools', icon: WrenchIcon },
  // `?page=`를 서버에서 검증(404·308)해야 해서 동적 페이지로 둔다.
  { name: '블로그', href: '/blog', icon: BookOpenIcon, prefetch: true },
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
