import type { HomeFeaturedMeta } from '@/types/home';
import type { AgeBand, IndoorOutdoor, RegionSlug } from '@/types/place-source';

export interface BlogPostMetadata {
  title: string;
  date: string;
  /** 내용이 마지막으로 재검증·수정된 날짜 (YYYY-MM-DD) */
  updatedAt?: string;
  author: string;
  excerpt: string;
  tags: string[];
  category: string;
  categorySlug: string;
  ogImage?: string;
  /** 목록 카드 전용 16:10 썸네일 경로 (공유 OG와 분리) */
  thumbnail?: string;
  homeFeatured?: HomeFeaturedMeta;
  /** 글이 다루는 장소 ID. 종료된 장소 주소의 리디렉션 계약에서 확인한다. */
  placeIds?: string[];
  /** 연관 수도권 지역 슬러그 */
  regions?: RegionSlug[];
  /** 적합 연령대 */
  ageBands?: AgeBand[];
  /** 실내/야외 구분 */
  indoorOutdoor?: IndoorOutdoor;
}

export interface BlogPostSummary extends BlogPostMetadata {
  slug: string;
}

export interface BlogPost extends BlogPostSummary {
  content: string;
}

export interface BlogCategory {
  name: string;
  slug: string;
  count: number;
}

export interface BlogPostOption {
  slug: string;
  title: string;
}

export interface BlogTocItem {
  id: string;
  text: string;
  level: number;
}

export interface PostsPageResponse {
  posts: BlogPostSummary[];
  hasMore: boolean;
  total: number;
  currentPage: number;
  totalPages: number;
}
