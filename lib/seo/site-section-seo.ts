import { buildBlogPaginationHref } from '../blog/pagination.ts';
import { normalizePositiveInteger } from '../places/place-list-contract.ts';

export interface MetadataInput {
  title: string;
  description: string;
  canonical: string;
  keywords?: string[];
  ogImage?: string;
  robots?: {
    index: boolean;
    follow: boolean;
  };
}

type PaginationMetadataOptions = {
  page?: string | number | boolean | null | undefined | string[];
  totalPages?: number;
};

type BlogListMetadataOptions = PaginationMetadataOptions;

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
}

export const SECTION_OG_IMAGES = {
  home: '/og-images/home-og-image.webp',
  homeBuying: '/og-images/home-buying-og-image.webp',
  mortgageRates: '/og-images/mortgage-rates-og-image.webp',
  moving: '/og-images/moving-og-image.webp',
  tools: '/og-images/tools-og-image.webp',
  benefits: '/og-images/benefits-og-image.webp',
  blog: '/og-images/blog-og-image.webp',
  about: '/og-images/about-og-image.webp',
  faq: '/og-images/faq-og-image.webp',
} as const;

export function createHomeMetadataInput(baseUrl: string): MetadataInput {
  const siteUrl = normalizeBaseUrl(baseUrl);

  return {
    title: '주거·생활비 – 매매 준비, 주담대 금리, 입주·이사 준비',
    description:
      '집을 사기 전 평수·필요한 현금·월 상환액을 계산하고, 주택담보대출 금리 정보와 잔금·이사 준비 순서를 한곳에서 확인하는 주거·생활비 가이드입니다.',
    canonical: siteUrl,
    keywords: [
      '주거비 계산',
      '아파트 매매 준비',
      '평수 계산',
      '주택 구입 자금 계산',
      '주택담보대출 금리',
      '잔금 준비',
      '이사 준비 체크리스트',
    ],
    ogImage: SECTION_OG_IMAGES.home,
  };
}

export function createBenefitsMetadataInput(baseUrl: string): MetadataInput {
  const siteUrl = normalizeBaseUrl(baseUrl);

  return {
    title: '육아 혜택·지원금',
    description:
      '부모급여, 아동수당, 지역 육아 혜택과 절약 가이드를 공식 출처 기준으로 정리한 육아 혜택 안내입니다.',
    canonical: `${siteUrl}/benefits`,
    keywords: [
      '육아 혜택',
      '육아 지원금',
      '부모급여',
      '아동수당',
      '서울 육아 지원',
      '경기 육아 혜택',
    ],
    ogImage: SECTION_OG_IMAGES.benefits,
  };
}

function normalizeMetadataPage(options: PaginationMetadataOptions): number {
  const page = normalizePositiveInteger(options.page, 1);

  if (!options.totalPages) {
    return page;
  }

  return Math.min(page, normalizePositiveInteger(options.totalPages, 1));
}

export function createBlogIndexMetadataInput(
  baseUrl: string,
  options: BlogListMetadataOptions = {}
): MetadataInput {
  const siteUrl = normalizeBaseUrl(baseUrl);
  const page = normalizeMetadataPage(options);
  const pageSuffix = page > 1 ? ` - 페이지 ${page}` : '';

  return {
    title: `블로그${pageSuffix}`,
    description:
      '생활가이드 및 팁 정보를 모았습니다. 생활 속 선택과 비용 판단에 필요한 내용을 비교표와 체크리스트 중심으로 빠르게 확인할 수 있게 정리합니다.',
    canonical: `${siteUrl}${buildBlogPaginationHref({
      page,
      totalPages: options.totalPages,
    })}`,
    keywords: [
      '생활가이드',
      '생활 팁',
      '생활 정보',
      '생활 판단 체크리스트',
      '비교 정보',
    ],
    ogImage: SECTION_OG_IMAGES.blog,
  };
}

export function createAboutMetadataInput(baseUrl: string): MetadataInput {
  const siteUrl = normalizeBaseUrl(baseUrl);

  return {
    title: 'Zento 소개',
    description:
      'Zento가 면적·비용 계산, 주택담보대출 금리 정보, 잔금·이사 준비를 어떤 기준과 출처로 정리하는지 설명하는 소개 페이지입니다.',
    canonical: `${siteUrl}/about`,
    keywords: [
      'Zento 소개',
      '주거·생활비 가이드',
      '주택 구입 비용 계산',
      '주택담보대출 금리 정보',
      '입주·이사 준비',
    ],
    ogImage: SECTION_OG_IMAGES.about,
  };
}

export function createFaqMetadataInput(baseUrl: string): MetadataInput {
  const siteUrl = normalizeBaseUrl(baseUrl);

  return {
    title: '자주 묻는 질문',
    description:
      '평수·주택 구입 비용·대출 계산기 사용법, 금리 정보의 기준일과 출처, 입주·이사 플래너 저장 방식에 대해 자주 묻는 질문과 면책 정보를 확인하세요.',
    canonical: `${siteUrl}/faq`,
    keywords: [
      'FAQ',
      '자주 묻는 질문',
      '계산 도구 사용법',
      '주택담보대출 금리 FAQ',
      '입주·이사 플래너 FAQ',
    ],
    ogImage: SECTION_OG_IMAGES.faq,
  };
}

export function createHomeBuyingMetadataInput(baseUrl: string): MetadataInput {
  const siteUrl = normalizeBaseUrl(baseUrl);

  return {
    title: '매매 준비 – 평수·필요한 현금·월 상환액 계산',
    description:
      '집을 사기 전에 확인할 세 가지를 순서대로 정리했습니다. 평수(면적)를 맞추고, 필요한 현금과 매달 갚을 대출 상환액을 계산해 보세요.',
    canonical: `${siteUrl}/home-buying`,
    keywords: [
      '아파트 매매 준비',
      '집 살 때 필요한 돈',
      '평수 계산',
      '주택 구입 자금 계산',
      '주택담보대출 월 상환액',
      'DSR 계산',
    ],
    ogImage: SECTION_OG_IMAGES.homeBuying,
  };
}

export function createMortgageRatesMetadataInput(
  baseUrl: string
): MetadataInput {
  const siteUrl = normalizeBaseUrl(baseUrl);

  return {
    title: '은행별 주택담보대출·전세자금대출 금리 - 공시 최저·최고금리',
    description:
      '은행별 주택담보대출과 전세자금대출의 고정·변동 공시 최저·최고금리를 공시월과 출처와 함께 보여줍니다.',
    canonical: `${siteUrl}/mortgage-rates`,
    keywords: [
      '주택담보대출 금리',
      '주담대 금리',
      '전세자금대출 금리',
      '전세대출 금리',
    ],
    ogImage: SECTION_OG_IMAGES.mortgageRates,
    robots: { index: false, follow: false },
  };
}

export function createMovingMetadataInput(baseUrl: string): MetadataInput {
  const siteUrl = normalizeBaseUrl(baseUrl);

  return {
    title: '입주·이사 준비 – 계약부터 전입신고까지 4단계 체크리스트',
    description:
      '계약 전부터 잔금·입주 준비, 이사 당일, 전입신고까지 이사할 때 해야 할 일을 4단계로 정리했습니다. 단계별 체크리스트와 공식 신청 경로를 확인하세요.',
    canonical: `${siteUrl}/moving`,
    keywords: [
      '이사 체크리스트',
      '입주 준비',
      '이사 준비 순서',
      '잔금일 할 일',
      '전입신고',
      '소유권이전등기',
    ],
    ogImage: SECTION_OG_IMAGES.moving,
  };
}

export function createToolsMainMetadataInput(baseUrl: string): MetadataInput {
  const siteUrl = normalizeBaseUrl(baseUrl);

  return {
    title: '도구 모음',
    description:
      '평수 환산, 주택 구입에 필요한 현금, 대출 월 상환액과 DSR처럼 집을 사고 옮길 때 쓰는 계산 도구와 생활 도구를 모았습니다.',
    canonical: `${siteUrl}/tools`,
    keywords: [
      '도구 모음',
      '평수 계산기',
      '주택 구입 비용 계산기',
      '대출 계산기',
      'DSR 계산기',
      '생활비 계산기',
    ],
    ogImage: SECTION_OG_IMAGES.tools,
  };
}
