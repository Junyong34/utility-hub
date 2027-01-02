export type ToolCategory =
  | 'generator'
  | 'converter'
  | 'calculator'
  | 'utility'
  | 'other';

export interface ToolFAQItem {
  question: string;
  answer: string;
}

export interface ToolHowToStep {
  name: string;
  text: string;
  image?: string;
  url?: string;
}

export interface ToolHomeFeaturedMeta {
  hotRank: number;
  badge?: string;
}

/**
 * A tool-owned, environment-neutral catalog record.
 *
 * Tool modules own these values. The aggregate catalog only registers them.
 */
export interface ToolManifest {
  id: string;
  name: string;
  /** 검색 결과 <title> 전용 문구. 미지정 시 name 사용. h1/카드에는 영향 없음 */
  seoTitle?: string;
  shortName?: string;
  breadcrumbLabel?: string;
  description: string;
  publishedAt: string;
  /** 세법·요율 등 기준 데이터의 최종 확인일 (ISO YYYY-MM-DD) */
  updatedAt?: string;
  keywords: string[];
  /** 도구 목록 검색용 별칭. 이름·설명에 없지만 실제로 찾는 말만 넣는다. */
  searchAliases?: string[];
  category: ToolCategory;
  /** 직접 만든 대표 그림(1200×630)의 사이트 안 경로. 공유 카드와 구조화 데이터에 같은 주소로 쓴다. */
  ogImage?: string;
  badge?: string;
  homeFeatured?: ToolHomeFeaturedMeta;
  color?: string;
  icon?: string;
  features?: string[];
  useCases?: string[];
  faq?: ToolFAQItem[];
  howTo?: ToolHowToStep[];
  applicationCategory?: string;
  estimatedTime?: string;
  tools?: string[];
  relatedTools?: string[];
}

/** Compatibility name used by legacy consumers during migration. */
export type ToolConfig = ToolManifest;

export interface ToolListItem {
  id: string;
  name: string;
  description: string;
  iconName: string;
  href: string;
  badge?: string;
  color: string;
  category?: ToolCategory;
  searchAliases?: string[];
}

/**
 * Deliberately small client-facing projection. SEO content stays server-side.
 */
export interface ToolNavigationItem {
  id: string;
  name: string;
  shortName: string;
  category: ToolCategory;
  href: string;
}
