/**
 * 주거·생활비 홈의 큐레이션 정의와 선택 규칙.
 * React·Next.js·파일시스템에 의존하지 않는 순수 데이터·함수만 둔다.
 */

export type HomeShortcutId = 'home-buying' | 'mortgage-rates' | 'moving';

export interface HomeShortcut {
  id: HomeShortcutId;
  href: string;
  stepLabel: string;
  title: string;
  description: string;
  ctaLabel: string;
}

/** 첫 화면의 세 주제 바로가기 */
export const HOME_SHORTCUTS: readonly HomeShortcut[] = [
  {
    id: 'home-buying',
    href: '/home-buying',
    stepLabel: '01 계약 전',
    title: '매매 준비',
    description: '평수 · 필요한 현금 · 월 상환액',
    ctaLabel: '계산 시작하기',
  },
  {
    id: 'mortgage-rates',
    href: '/mortgage-rates',
    stepLabel: '02 금리 확인',
    title: '주택담보대출 금리',
    description: '은행별 주담대·전세대출 최저·최고금리',
    ctaLabel: '공시 금리 보기',
  },
  {
    id: 'moving',
    href: '/moving',
    stepLabel: '03 계약 후',
    title: '입주·이사 준비',
    description: '잔금 · 납부 내역 · 인테리어 일정 · 할 일 · 인쇄',
    ctaLabel: '단계별 준비 보기',
  },
];

export const HOME_HERO_TRUST_SIGNALS: readonly string[] = [
  '금융감독원·공식 안내 출처 표기',
  '가입 없이 바로 계산',
  '플래너 기록은 이 기기에만 저장',
];

/** 홈 "자주 쓰는 계산기"에 노출할 도구 ID와 순서 (도구 카탈로그 ID 기준) */
export const HOME_FEATURED_TOOL_IDS = [
  'affordable-home-price-calculator',
  'pyeong-calculator',
  'home-buying-funds-calculator',
  'loan-calculator',
  'dsr-calculator',
] as const;

/** 카드 아래 한 줄 요약. 이름·주소·아이콘은 도구 카탈로그에서 가져온다. */
export const HOME_FEATURED_TOOL_HINTS: Record<
  (typeof HOME_FEATURED_TOOL_IDS)[number],
  string
> = {
  'affordable-home-price-calculator': '내 자산·대출로 계산',
  'pyeong-calculator': '㎡ ↔ 평',
  'home-buying-funds-calculator': '필요한 현금',
  'loan-calculator': '월 상환액 · 총이자',
  'dsr-calculator': '대출 한도 확인',
};

/** 카탈로그 항목에서 지정한 ID만 지정한 순서로 고른다. 없는 ID는 건너뛴다. */
export function selectByIds<T extends { id: string }>(
  items: readonly T[],
  ids: readonly string[]
): T[] {
  const byId = new Map(items.map(item => [item.id, item]));
  return ids.flatMap(id => {
    const item = byId.get(id);
    return item ? [item] : [];
  });
}

/** 홈 하단 "더 많은 계산기"에 노출할 도구 ID와 순서 */
export const HOME_MORE_TOOL_IDS = [
  'pyeong-calculator',
  'subscription-score-calculator',
  'rent-conversion-calculator',
  'acquisition-tax-calculator',
] as const;

/** 주거비 주제와 맞는 블로그 글 (categorySlug/slug) */
export const HOME_GUIDE_POST_KEYS = [
  'investment/apartment-purchase-extra-costs-checklist',
  'investment/first-time-buyer-acquisition-tax-guide',
  'investment/national-housing-bond-cost-guide',
  'investment/loan-calculator-total-interest-guide',
] as const;

/** 홈 하단 "읽어볼 가이드" 큐레이션 글 (최대 2건) */
export const HOME_CURATED_GUIDE_KEYS = [
  'investment/apartment-purchase-extra-costs-checklist',
  'investment/loan-calculator-total-interest-guide',
] as const;

export const HOME_GUIDE_LIMIT = 4;

const HOME_GUIDE_BADGE_LABELS: Record<string, string> = {
  'investment/apartment-purchase-extra-costs-checklist': '매매 비용',
  'investment/loan-calculator-total-interest-guide': '대출',
  'investment/first-time-buyer-acquisition-tax-guide': '세금',
  'investment/national-housing-bond-cost-guide': '매매 비용',
};

export function resolveHomeGuideLabel(
  categorySlug: string,
  slug: string
): string | undefined {
  return HOME_GUIDE_BADGE_LABELS[`${categorySlug}/${slug}`];
}

export interface HomeGuidePostSource {
  slug: string;
  categorySlug: string;
  title: string;
  excerpt?: string;
  date: string;
}

export interface HomeGuideItem {
  href: string;
  title: string;
  description?: string;
  label?: string;
}

/** 주제 글이 하나도 없을 때 대신 보여줄 안내 */
export const HOME_FALLBACK_GUIDES: readonly HomeGuideItem[] = [
  {
    href: '/tools/pyeong-calculator#area-guide',
    title: '전용·공급·계약면적, 계산엔 무엇을 쓸까',
  },
  {
    href: '/moving',
    title: '계약 이후 이사 전후까지, 단계별로 할 일',
  },
];

/**
 * 홈 가이드 목록: 주거비 주제 글만 최신순으로 고른다.
 * 해당 글이 하나도 없으면 면적·이사 안내 링크로 대신한다.
 */
export function selectHomeGuides(
  posts: readonly HomeGuidePostSource[],
  keys: readonly string[] = HOME_GUIDE_POST_KEYS,
  limit: number = HOME_GUIDE_LIMIT
): HomeGuideItem[] {
  const wanted = new Set(keys);
  const guides = posts
    .filter(post => wanted.has(`${post.categorySlug}/${post.slug}`))
    .sort((left, right) => right.date.localeCompare(left.date))
    .slice(0, limit)
    .map(post => {
      const label = resolveHomeGuideLabel(post.categorySlug, post.slug);
      return {
        href: `/blog/${post.categorySlug}/${post.slug}`,
        title: post.title,
        description: post.excerpt,
        ...(label ? { label } : {}),
      };
    });

  return guides.length > 0 ? guides : [...HOME_FALLBACK_GUIDES];
}

export interface HomeStageToolItem {
  id: string;
  name: string;
  description: string;
  href: string;
  iconName: string;
  badge?: string;
}

export interface HomeStageToolGroupInput {
  id: string;
  section: string;
  name: string;
  description: string;
  tools: readonly HomeStageToolItem[];
}

export interface HomeStageToolGroup {
  id: string;
  name: string;
  description: string;
  hubHref?: string;
  hubLabel?: string;
  tools: HomeStageToolItem[];
}

const GROUP_HUB_LINKS: Record<string, { href: string; label: string }> = {
  'purchase-costs': { href: '/home-buying', label: '매매 비용 보기' },
  'loans-rates': { href: '/mortgage-rates', label: '금리 비교 보기' },
  renting: { href: '/moving', label: '이사 준비 보기' },
};

/** 부동산 계산기 그룹마다 대표 도구를 최대 2개씩 고른다. */
export function selectStageRepresentativeToolGroups(
  groups: readonly HomeStageToolGroupInput[],
  perGroupLimit: number = 2
): HomeStageToolGroup[] {
  return groups
    .filter(group => group.section === 'real-estate')
    .map(group => {
      const hub = GROUP_HUB_LINKS[group.id];
      return {
        id: group.id,
        name: group.name,
        description: group.description,
        ...(hub ? { hubHref: hub.href, hubLabel: hub.label } : {}),
        tools: group.tools.slice(0, perGroupLimit),
      };
    })
    .filter(group => group.tools.length > 0);
}
