export const JANGBOL_ORIGIN = 'https://jangbol.kr' as const;

export const JANGBOL_PATHS = {
  home: '/',
  unitPrice: '/unit-price',
  products: '/products',
  seasonal: '/seasonal',
  seasonalDownloads: '/seasonal/downloads',
  babyFood: '/baby-food',
  babyFoodPairings: '/baby-food/pairings',
  babyFoodFruits: '/baby-food/fruits',
} as const;

export type JangbolPath = (typeof JANGBOL_PATHS)[keyof typeof JANGBOL_PATHS];

export type JangbolCalloutVariant =
  | 'seasonal-calendar'
  | 'parenting'
  | 'benefits'
  | 'consumer'
  | 'sister-service';

export interface JangbolUtmLinkOptions {
  path: string;
  campaign: string;
  content: string;
  source?: string;
  medium?: string;
}

/**
 * 장볼날 웹 페이지 직접 링크에 Zento 유입 추적용 UTM 파라미터를 붙인다.
 * 기존 경로에 쿼리가 있어도 유지하면서 UTM 파라미터만 안전하게 설정한다.
 */
export function buildJangbolUrl({
  path,
  campaign,
  content,
  source = 'zento',
  medium = 'referral',
}: JangbolUtmLinkOptions): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(normalizedPath, JANGBOL_ORIGIN);
  url.searchParams.set('utm_source', source);
  url.searchParams.set('utm_medium', medium);
  url.searchParams.set('utm_campaign', campaign);
  url.searchParams.set('utm_content', content);
  return url.toString();
}

export interface JangbolBlogCalloutMatch {
  variant: Exclude<JangbolCalloutVariant, 'sister-service'>;
  utmContent: string;
}

const BLOG_CATEGORY_CALLOUT_MAP: Readonly<
  Record<string, JangbolBlogCalloutMatch>
> = {
  parenting: {
    variant: 'parenting',
    utmContent: 'blog_parenting_card',
  },
  benefits: {
    variant: 'benefits',
    utmContent: 'blog_benefits_card',
  },
  consumer: {
    variant: 'consumer',
    utmContent: 'blog_consumer_card',
  },
  lotto: {
    variant: 'seasonal-calendar',
    utmContent: 'blog_lotto_card',
  },
};

export function getJangbolBlogCallout(
  categorySlug: string
): JangbolBlogCalloutMatch | null {
  return BLOG_CATEGORY_CALLOUT_MAP[categorySlug] ?? null;
}
