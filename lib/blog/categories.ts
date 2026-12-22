/**
 * 블로그 카테고리 슬러그와 표시 이름 매핑.
 *
 * `proxy.ts`(Edge/Node)에서도 파일시스템 접근 없이 공개 카테고리 여부를 판별할 수 있도록
 * 순수 상수로 분리합니다.
 */
export const BLOG_CATEGORY_NAMES: Readonly<Record<string, string>> = {
  parking: '주차',
  development: '개발',
  consumer: '소비자 정보',
  'ai-image-creator': 'AI',
  investment: '투자',
  lotto: '로또',
  places: '아이와 갈 곳',
  benefits: '혜택·지원금',
  parenting: '육아',
  uncategorized: '미분류',
};

/**
 * 현재 공개 발행 중인 블로그 카테고리 슬러그 목록.
 * 계약 테스트(tests/contracts/public-surface.test.mjs)가 실제 `content/posts` 디렉터리와 일치함을 검증합니다.
 */
export const PUBLISHED_BLOG_CATEGORY_SLUGS = [
  'ai-image-creator',
  'benefits',
  'consumer',
  'investment',
  'lotto',
  'parenting',
  'parking',
  'places',
] as const;

export const PUBLISHED_BLOG_CATEGORY_SLUG_SET: ReadonlySet<string> = new Set(
  PUBLISHED_BLOG_CATEGORY_SLUGS
);
