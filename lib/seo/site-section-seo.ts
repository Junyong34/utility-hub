import {
  buildBlogPaginationHref,
  normalizePositiveInteger,
} from '../blog/pagination.ts';

export interface MetadataInput {
  title: string;
  description: string;
  canonical: string;
  rssUrl?: string;
  keywords?: string[];
  ogImage?: string;
  robots?: {
    index: boolean;
    follow: boolean;
  };
}

type PaginationMetadataOptions = {
  page?: string | number | null | undefined | string[];
  totalPages?: number;
};

type BlogListMetadataOptions = PaginationMetadataOptions;

export interface BlogCategoryMetadataOptions extends PaginationMetadataOptions {
  categorySlug: string;
  categoryName: string;
  postCount: number;
  ogImage?: string;
}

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
  apartments: '/og-images/apartments-og-image.webp',
  apartmentsReport: '/og-images/apartments-report-og-image.webp',
} as const;

export function createHomeMetadataInput(baseUrl: string): MetadataInput {
  const siteUrl = normalizeBaseUrl(baseUrl);

  return {
    title: 'Zento 주택 구입 비용과 이사 준비',
    description:
      '아파트 단지를 찾거나 매매가로 취득세와 중개보수를 계산하세요. 현금과 소득을 입력하면 예산과 월 상환액도 살펴볼 수 있어요.',
    canonical: siteUrl,
    keywords: [
      '주택 구입 비용 계산기',
      '취득세 계산기',
      '중개보수 계산기',
      '주담대 한도 계산기',
      'DSR 계산기',
      '평수 계산기',
      '전월세 전환 계산기',
      '청약가점 계산기',
      '이사 준비 체크리스트',
      '주택담보대출 금리',
      '아파트 실거래가 조회',
      '아파트 단지 검색',
      '아파트 매수 자금 리포트',
      '마곡 아파트 실거래가',
      '내집마련 자금 계획',
    ],
    ogImage: SECTION_OG_IMAGES.home,
  };
}

export function createBenefitsMetadataInput(baseUrl: string): MetadataInput {
  const siteUrl = normalizeBaseUrl(baseUrl);

  return {
    title: '생활·육아·주거 혜택·지원금 – 정부·지자체 지원 및 세제 혜택 정리',
    description:
      '부모급여·아동수당·지역 돌봄 지원금부터 신생아 특례·디딤돌·버팀목 정책대출, 월세 세액공제·생애최초 취득세 감면까지 공식 출처와 기준일 중심으로 정리했습니다.',
    canonical: `${siteUrl}/benefits`,
    keywords: [
      '생활 혜택 지원금',
      '육아 혜택',
      '육아 지원금',
      '부모급여',
      '아동수당',
      '신생아 특례대출 조건',
      '디딤돌대출 자격',
      '월세 세액공제',
      '생애최초 취득세 감면',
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
    title: `주거·부동산·생활 실전 가이드 블로그${pageSuffix}`,
    description:
      '아파트 매매 부대비용, 생애최초 취득세 감면, 국민주택채권, 대출 이자 계산부터 공영주차장 요금·육아 지원금·소비자 정보까지 비교표와 체크리스트로 정리합니다.',
    canonical: `${siteUrl}${buildBlogPaginationHref({
      page,
      totalPages: options.totalPages,
    })}`,
    rssUrl: `${siteUrl}/rss.xml`,
    keywords: [
      '부동산 실전 가이드',
      '아파트 매매 부대비용',
      '생애최초 취득세 감면',
      '국민주택채권 계산',
      '대출 이자 비교',
      '주차장 요금 정보',
      '육아 지원금 가이드',
      '생활 정보 블로그',
    ],
    ogImage: SECTION_OG_IMAGES.blog,
  };
}

const BLOG_CATEGORY_SEO_PROFILES: Record<
  string,
  {
    title: string;
    description: string;
    keywords: string[];
  }
> = {
  investment: {
    title: '부동산·금융·투자 실전 가이드 – 취득세·매매 부대비용·대출·채권 정리',
    description:
      '아파트 매매 부대비용, 생애최초 취득세 감면, 국민주택채권 실부담액, 대출 총이자 비교와 예적금·재테크 핵심 기준을 법령·공시 출처 기반으로 정리했습니다.',
    keywords: [
      '아파트 매매 부대비용',
      '생애최초 취득세 감면',
      '국민주택채권 실부담액',
      '대출 총이자 계산',
      '부동산 세금 가이드',
      '예적금 이자 비교',
    ],
  },
  parking: {
    title: '전국 주요 시설·병원·박물관 주차장 요금·무료 주차·할인 가이드',
    description:
      '수도권·전국 박물관, 병원, 공원, 대형 쇼핑몰 등 주요 시설 주차장 요금과 무료 주차 조건, 할인 팁, 인근 공영주차장 정보를 빠르게 확인하세요.',
    keywords: [
      '주차장 요금 안내',
      '무료 주차 정보',
      '공영주차장 할인',
      '병원 주차 요금',
      '박물관 주차장',
      '아이와 가볼만한곳 주차',
    ],
  },
  benefits: {
    title: '정부·지자체 혜택·지원금 신청 조건 및 공식 출처 가이드',
    description:
      '부모급여·아동수당, 아이돌봄서비스, 경기도 가족돌봄수당, 인천 천사지원금 등 정부·지자체 지원금의 대상 요건, 신청 기간, 지급 금액을 공식 출처 기준으로 정리했습니다.',
    keywords: [
      '육아 지원금',
      '정부 지원 혜택',
      '부모급여 아동수당',
      '경기도 가족돌봄수당',
      '인천 천사지원금',
      '아이돌봄서비스 지원',
    ],
  },
  parenting: {
    title: '영유아 육아·보육·돌봄 실전 체크리스트 및 생활 가이드',
    description:
      '어린이집 대기 신청, 아기 열 날 때 대처, 유아식·생활 습관, 돌봄 준비까지 1~7세 부모가 바로 써먹을 육아 체크리스트와 실전 가이드를 모았습니다.',
    keywords: [
      '육아 실전 가이드',
      '어린이집 입소 대기',
      '영유아 돌봄 체크리스트',
      '육아 생활 정보',
    ],
  },
  places: {
    title: '수도권 아이와 가볼 만한 곳·실내 나들이 장소 비교 가이드',
    description:
      '서울·경기·인천에서 비 오는 날이나 주말에 아이와 함께 가기 좋은 실내 체험관, 어린이 박물관, 공원 나들이 코스를 연령·동반 조건별로 정리했습니다.',
    keywords: [
      '아이와 가볼만한곳',
      '수도권 실내 나들이',
      '비오는날 아이와 갈곳',
      '어린이 박물관 추천',
    ],
  },
  consumer: {
    title: '생활용품·가전 품질비교 및 안전 실태 가이드',
    description:
      '한국소비자원 시험평가와 안전 실태 조사를 바탕으로 공기청정기·식기세척기·가습기·생활용품의 품질과 선택 기준을 비교표로 정리했습니다.',
    keywords: [
      '소비자 정보',
      '생활가전 품질비교',
      '생활용품 안전 실태',
      '한국소비자원 비교',
    ],
  },
  lotto: {
    title: 'AI 로또 번호 추천 활용법 및 사용 가이드',
    description:
      'AI 가중 통계·MBTI·행운 번호 등 로또 번호 추천 도구의 기능별 사용법과 이용 시 주의사항을 정리했습니다.',
    keywords: ['AI 로또 번호 추천', '로또 번호 통계', '로또 추천 사용법'],
  },
  'ai-image-creator': {
    title: 'AI 이미지 생성·광고 비주얼 프롬프트 작성 실전 가이드',
    description:
      '초보자도 바로 활용할 수 있는 제품·광고 비주얼 변환 AI 이미지 생성 프롬프트 설계 원칙과 실전 예시를 정리했습니다.',
    keywords: ['AI 이미지 생성', '프롬프트 작성법', '광고 비주얼 AI'],
  },
};

export function createBlogCategoryMetadataInput(
  baseUrl: string,
  options: BlogCategoryMetadataOptions
): MetadataInput {
  const siteUrl = normalizeBaseUrl(baseUrl);
  const page = normalizeMetadataPage(options);
  const pageSuffix = page > 1 ? ` - 페이지 ${page}` : '';
  const profile = BLOG_CATEGORY_SEO_PROFILES[options.categorySlug];

  const title = profile
    ? `${profile.title}${pageSuffix}`
    : `${options.categoryName} 가이드${pageSuffix}`;
  const description = profile
    ? `${profile.description} (총 ${options.postCount}개 가이드)`
    : `${options.categoryName} 관련 실전 가이드와 참고 글을 모았습니다. 총 ${options.postCount}개의 글이 있습니다.`;
  const keywords = profile
    ? profile.keywords
    : [options.categoryName, '실전 가이드', '비교', '체크리스트'];

  return {
    title,
    description,
    canonical: `${siteUrl}${buildBlogPaginationHref({
      categorySlug: options.categorySlug,
      page,
      totalPages: options.totalPages,
    })}`,
    rssUrl: `${siteUrl}/rss.xml`,
    keywords,
    ogImage: options.ogImage ?? SECTION_OG_IMAGES.blog,
  };
}

export function createAboutMetadataInput(baseUrl: string): MetadataInput {
  const siteUrl = normalizeBaseUrl(baseUrl);

  return {
    title:
      'Zento 서비스 소개 – 주거·부동산 계산기 및 입주·이사 가이드 운영 기준',
    description:
      'Zento가 평수·취득세·중개보수·주담대 한도·전월세·청약·증여세 계산과 주택담보대출 공시 금리, 입주·이사 플래너를 어떤 공식 출처와 기준으로 운영하는지 소개합니다.',
    canonical: `${siteUrl}/about`,
    keywords: [
      'Zento 소개',
      '주거·생활비 가이드',
      '부동산 계산기 출처',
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
    title: '자주 묻는 질문 (FAQ) – 부동산·대출·세금 계산기 및 입주·이사 안내',
    description:
      '평수·주택 구입 비용·취득세·중개보수·DSR·주담대 한도·정책대출·전월세·청약·증여·상속세 계산기 사용법과 금리 기준일, 입주·이사 플래너 저장 방식을 확인하세요.',
    canonical: `${siteUrl}/faq`,
    keywords: [
      'FAQ',
      '자주 묻는 질문',
      '부동산 계산기 FAQ',
      '취득세 계산기 사용법',
      'DSR 계산기 FAQ',
      '주택담보대출 금리 FAQ',
      '입주·이사 플래너 FAQ',
    ],
    ogImage: SECTION_OG_IMAGES.faq,
  };
}

export function createHomeBuyingMetadataInput(baseUrl: string): MetadataInput {
  const siteUrl = normalizeBaseUrl(baseUrl);

  return {
    title:
      '아파트·주택 매매 준비 – 단지 검색·부대비용·필요 현금·대출 상환 계산',
    description:
      '아파트 단지를 찾아 실거래를 확인하거나 매매가로 취득세·중개보수 부대비용과 실제 필요 현금, 주담대 한도와 월 대출 상환액, 평수 환산까지 순서대로 계산해 보세요.',
    canonical: `${siteUrl}/home-buying`,
    keywords: [
      '아파트 매매 준비',
      '아파트 단지 검색',
      '아파트 실거래가 조회',
      '아파트 매수 자금 리포트',
      '마곡 아파트 실거래가',
      '내집마련 자금 계획',
      '집 살 때 필요한 돈',
      '주택 구입 비용 계산기',
      '취득세 계산기',
      '중개보수 계산기',
      '주담대 한도 계산기',
      'DSR 계산기',
      '평수 계산기',
    ],
    ogImage: SECTION_OG_IMAGES.homeBuying,
  };
}

/** 시범 공개 중이라 검색에서 제외한다. 정식 공개 때 `robots`를 지우고 사이트맵에 넣는다. */
export function createPurchaseGuideMetadataInput(
  baseUrl: string
): MetadataInput {
  const siteUrl = normalizeBaseUrl(baseUrl);

  return {
    title: '아파트 매수 과정 – 단계별 비용과 계산기',
    description:
      '예산부터 대출, 계약, 잔금·등기, 이사, 보유까지 아파트를 살 때 언제 어떤 돈이 나가는지 보고 단계에 맞는 계산기를 찾아보세요.',
    canonical: `${siteUrl}/home-buying/guide`,
    ogImage: SECTION_OG_IMAGES.homeBuying,
    robots: { index: false, follow: false },
  };
}

export function createApartmentsExploreMetadataInput(
  baseUrl: string
): MetadataInput {
  const siteUrl = normalizeBaseUrl(baseUrl);

  return {
    title: '서울·경기 아파트 실거래가 조회와 매수 비용 계산',
    description:
      '서울 25개 구와 경기 지원 지역에서 단지를 찾고, 면적별 최근 거래와 매수에 필요한 현금을 확인하세요.',
    canonical: `${siteUrl}/home-buying/apartments`,
    keywords: [
      '아파트 실거래가 조회',
      '아파트 단지 검색',
      '서울 아파트 실거래가',
      '경기 아파트 실거래가',
      '아파트 매수 자금 계산',
      '아파트 매매 부대비용 계산',
      '전용면적별 실거래가',
      '아파트 관리비 조회',
      '서울 아파트 지도',
      '내집마련 자금 계산',
      '집 살 때 필요한 현금',
    ],
    ogImage: SECTION_OG_IMAGES.apartments,
  };
}

export function createPurchaseReportMetadataInput(
  baseUrl: string
): MetadataInput {
  const siteUrl = normalizeBaseUrl(baseUrl);

  return {
    title: '아파트 매수 자금 리포트 – 잔금 부족액과 월 여유 자금',
    description:
      '계약부터 입주까지 필요한 돈과 대출 상환 후 남는 생활비를 확인하세요. 가상 사례로 먼저 살펴볼 수 있습니다.',
    canonical: `${siteUrl}/home-buying/apartments/report`,
    keywords: [
      '아파트 매수 자금 리포트',
      '내집마련 자금 계획',
      '주택 매수 적합성 분석',
      '잔금 자금 일정표',
      '주담대 한도 LTV DSR 분석',
      '금리 상승 월 상환액 시뮬레이션',
      '아파트 구입 필요 현금 계산',
      '매수 후 월 현금흐름',
      '계약금 중도금 잔금 계획',
      '내집마련 현금 부족 계산',
    ],
    ogImage: SECTION_OG_IMAGES.apartmentsReport,
  };
}

export function createMortgageRatesMetadataInput(
  baseUrl: string
): MetadataInput {
  const siteUrl = normalizeBaseUrl(baseUrl);

  return {
    title: '은행별 주택담보대출·전세자금대출 금리 – 공시 최저·최고금리',
    description:
      '은행별 주택담보대출과 전세자금대출의 고정·변동 공시 최저·최고금리를 공시월·출처와 함께 확인하고 월 상환액과 대출 한도를 바로 계산하세요.',
    canonical: `${siteUrl}/mortgage-rates`,
    keywords: [
      '주택담보대출 금리',
      '주담대 금리 비교',
      '전세자금대출 금리',
      '은행별 공시 금리',
    ],
    ogImage: SECTION_OG_IMAGES.mortgageRates,
    robots: { index: false, follow: false },
  };
}

export function createMovingMetadataInput(baseUrl: string): MetadataInput {
  const siteUrl = normalizeBaseUrl(baseUrl);

  return {
    title: '입주·이사 준비 체크리스트 – 잔금·등기·전입신고 4단계 가이드',
    description:
      '계약 전 확인부터 잔금·소유권이전등기, 이사 당일 점검, 전입신고·확정일자까지 입주·이사 할 일을 4단계 체크리스트와 공식 신청 경로로 정리했습니다.',
    canonical: `${siteUrl}/moving`,
    keywords: [
      '이사 체크리스트',
      '입주 준비 체크리스트',
      '이사 준비 순서',
      '잔금일 준비물',
      '전입신고 방법',
      '소유권이전등기',
      '확정일자',
      '전세보증보험',
    ],
    ogImage: SECTION_OG_IMAGES.moving,
  };
}

export function createToolsMainMetadataInput(baseUrl: string): MetadataInput {
  const siteUrl = normalizeBaseUrl(baseUrl);

  return {
    title:
      '부동산·주거비 계산기 및 생활 도구 모음 – 취득세·대출·전월세·청약·세금',
    description:
      '평수 환산, 주택 구입 비용, 취득세, 중개보수(복비), 주담대·DSR 한도, 전월세 전환, 월세 세액공제, 전세보증보험, 청약가점, 증여·상속세까지 무료 계산 도구를 모았습니다.',
    canonical: `${siteUrl}/tools`,
    keywords: [
      '부동산 계산기 모음',
      '주택 구입 비용 계산기',
      '취득세 계산기',
      '중개보수 계산기',
      '주담대 한도 계산기',
      'DSR 계산기',
      '대출 이자 계산기',
      '전월세 전환 계산기',
      '청약가점 계산기',
      '증여세 계산기',
      '평수 계산기',
    ],
    ogImage: SECTION_OG_IMAGES.tools,
  };
}
