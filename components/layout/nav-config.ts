import {
  BookOpenIcon,
  Building2Icon,
  CalculatorIcon,
  TruckIcon,
  WrenchIcon,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  name: string;
  /** 모바일 하단 메뉴처럼 좁은 곳에서 쓰는 이름. 없으면 `name`을 쓴다. */
  shortName?: string;
  href: string;
  icon?: LucideIcon;
  /**
   * 동적 페이지도 화면 전체를 미리 받는다. 메뉴가 보일 때마다 서버 요청이 생기므로
   * 정적으로 만들 수 없는 페이지에만 쓴다. 생략하면 Next.js 기본 동작을 따른다.
   */
  prefetch?: true;
  /** 광고·분석 스크립트가 없는 독립 레이아웃 화면. 문서 전체를 새로 연다. */
  hasStandaloneLayout?: true;
  /** PC 헤더에서 구분선 뒤에 두는 보조 링크 */
  isSecondary?: true;
}

/**
 * 주 네비게이션 — Header & BottomNav
 * 순서: 매매 비용 → 아파트 찾기 → 입주·이사 → 전체 도구 → 블로그 (홈은 로고로 이동)
 * 금리(/mortgage-rates)는 대출 계산기와 매매 비용, 전체 도구에서 연결한다.
 */
export const NAV_ITEMS: NavItem[] = [
  {
    name: '매매 비용',
    shortName: '매매비용',
    href: '/home-buying',
    icon: CalculatorIcon,
  },
  {
    name: '아파트 찾기',
    shortName: '아파트',
    href: '/home-buying/apartments',
    icon: Building2Icon,
    hasStandaloneLayout: true,
  },
  { name: '입주·이사', shortName: '이사', href: '/moving', icon: TruckIcon },
  { name: '전체 도구', shortName: '도구', href: '/tools', icon: WrenchIcon },
  // `?page=`를 서버에서 검증(404·308)해야 해서 동적 페이지로 둔다.
  {
    name: '블로그',
    href: '/blog',
    icon: BookOpenIcon,
    prefetch: true,
    isSecondary: true,
  },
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
