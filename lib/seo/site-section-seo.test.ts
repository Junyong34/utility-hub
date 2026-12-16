import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SECTION_OG_IMAGES,
  createAboutMetadataInput,
  createApartmentsExploreMetadataInput,
  createBlogCategoryMetadataInput,
  createBlogIndexMetadataInput,
  createBenefitsMetadataInput,
  createFaqMetadataInput,
  createHomeBuyingMetadataInput,
  createHomeMetadataInput,
  createMortgageRatesMetadataInput,
  createMovingMetadataInput,
  createPurchaseReportMetadataInput,
  createToolsMainMetadataInput,
} from './site-section-seo.ts';

test('createBenefitsMetadataInput은 benefits canonical과 확장된 제목을 반환한다', () => {
  const result = createBenefitsMetadataInput('https://www.zento.kr');

  assert.equal(
    result.title,
    '생활·육아·주거 혜택·지원금 – 정부·지자체 지원 및 세제 혜택 정리'
  );
  assert.equal(result.canonical, 'https://www.zento.kr/benefits');
});

test('주요 네비게이션 페이지는 서로 다른 정적 OG 이미지를 반환한다', () => {
  const baseUrl = 'https://www.zento.kr';
  const metadataByPath = {
    '/': createHomeMetadataInput(baseUrl),
    '/tools': createToolsMainMetadataInput(baseUrl),
    '/benefits': createBenefitsMetadataInput(baseUrl),
    '/blog': createBlogIndexMetadataInput(baseUrl),
  };

  const ogImagesByPath = Object.fromEntries(
    Object.entries(metadataByPath).map(([path, metadata]) => [
      path,
      metadata.ogImage,
    ])
  );

  assert.equal(
    new Set(Object.values(metadataByPath).map(metadata => metadata.ogImage))
      .size,
    4
  );
  assert.deepEqual(ogImagesByPath, {
    '/': '/og-images/home-og-image.webp',
    '/tools': '/og-images/tools-og-image.webp',
    '/benefits': '/og-images/benefits-og-image.webp',
    '/blog': '/og-images/blog-og-image.webp',
  });
});

test('createBlogIndexMetadataInput은 블로그 페이지네이션 canonical을 자기 URL로 반환한다', () => {
  const result = createBlogIndexMetadataInput('https://www.zento.kr', {
    page: '2',
  });

  assert.equal(result.title, '주거·부동산·생활 실전 가이드 블로그 - 페이지 2');
  assert.equal(result.canonical, 'https://www.zento.kr/blog?page=2');
});

test('createBlogCategoryMetadataInput은 카테고리 맞춤 제목과 페이지네이션 canonical을 반환한다', () => {
  const investment = createBlogCategoryMetadataInput('https://www.zento.kr', {
    categorySlug: 'investment',
    categoryName: '투자',
    postCount: 6,
  });
  const parkingPage2 = createBlogCategoryMetadataInput('https://www.zento.kr', {
    categorySlug: 'parking',
    categoryName: '주차',
    postCount: 52,
    page: 2,
    totalPages: 3,
  });

  assert.equal(
    investment.title,
    '부동산·금융·투자 실전 가이드 – 취득세·매매 부대비용·대출·채권 정리'
  );
  assert.equal(investment.canonical, 'https://www.zento.kr/blog/investment');
  assert.match(investment.description, /총 6개 가이드/);
  assert.equal(
    parkingPage2.title,
    '전국 주요 시설·병원·박물관 주차장 요금·무료 주차·할인 가이드 - 페이지 2'
  );
  assert.equal(
    parkingPage2.canonical,
    'https://www.zento.kr/blog/parking?page=2'
  );
});

test('SECTION_OG_IMAGES는 모든 섹션에 중복 없는 비어 있지 않은 정적 경로를 제공한다', () => {
  const entries = Object.entries(SECTION_OG_IMAGES);
  assert.equal(entries.length, 11);

  for (const [key, ogPath] of entries) {
    assert.equal(
      typeof ogPath,
      'string',
      `${key} OG 경로가 문자열이어야 합니다.`
    );
    assert.ok(
      ogPath.startsWith('/og-images/'),
      `${key} OG 경로는 /og-images/로 시작해야 합니다.`
    );
    assert.ok(
      ogPath.endsWith('.webp'),
      `${key} OG 경로는 .webp 확장자여야 합니다.`
    );
  }

  assert.equal(new Set(Object.values(SECTION_OG_IMAGES)).size, entries.length);
});

test('모든 섹션 메타데이터 헬퍼는 화면별 고유 OG 이미지와 canonical을 반환한다', () => {
  const baseUrl = 'https://www.zento.kr';
  const allSectionMetadata = {
    '/': {
      metadata: createHomeMetadataInput(baseUrl),
      expectedOgImage: SECTION_OG_IMAGES.home,
      expectedCanonical: 'https://www.zento.kr',
    },
    '/home-buying': {
      metadata: createHomeBuyingMetadataInput(baseUrl),
      expectedOgImage: SECTION_OG_IMAGES.homeBuying,
      expectedCanonical: 'https://www.zento.kr/home-buying',
    },
    '/home-buying/apartments': {
      metadata: createApartmentsExploreMetadataInput(baseUrl),
      expectedOgImage: SECTION_OG_IMAGES.apartments,
      expectedCanonical: 'https://www.zento.kr/home-buying/apartments',
    },
    '/home-buying/apartments/report': {
      metadata: createPurchaseReportMetadataInput(baseUrl),
      expectedOgImage: SECTION_OG_IMAGES.apartmentsReport,
      expectedCanonical: 'https://www.zento.kr/home-buying/apartments/report',
    },
    '/mortgage-rates': {
      metadata: createMortgageRatesMetadataInput(baseUrl),
      expectedOgImage: SECTION_OG_IMAGES.mortgageRates,
      expectedCanonical: 'https://www.zento.kr/mortgage-rates',
    },
    '/moving': {
      metadata: createMovingMetadataInput(baseUrl),
      expectedOgImage: SECTION_OG_IMAGES.moving,
      expectedCanonical: 'https://www.zento.kr/moving',
    },
    '/tools': {
      metadata: createToolsMainMetadataInput(baseUrl),
      expectedOgImage: SECTION_OG_IMAGES.tools,
      expectedCanonical: 'https://www.zento.kr/tools',
    },
    '/benefits': {
      metadata: createBenefitsMetadataInput(baseUrl),
      expectedOgImage: SECTION_OG_IMAGES.benefits,
      expectedCanonical: 'https://www.zento.kr/benefits',
    },
    '/blog': {
      metadata: createBlogIndexMetadataInput(baseUrl),
      expectedOgImage: SECTION_OG_IMAGES.blog,
      expectedCanonical: 'https://www.zento.kr/blog',
    },
    '/about': {
      metadata: createAboutMetadataInput(baseUrl),
      expectedOgImage: SECTION_OG_IMAGES.about,
      expectedCanonical: 'https://www.zento.kr/about',
    },
    '/faq': {
      metadata: createFaqMetadataInput(baseUrl),
      expectedOgImage: SECTION_OG_IMAGES.faq,
      expectedCanonical: 'https://www.zento.kr/faq',
    },
  };

  const ogImages = Object.values(allSectionMetadata).map(
    entry => entry.metadata.ogImage
  );

  assert.equal(new Set(ogImages).size, Object.keys(allSectionMetadata).length);

  for (const [route, entry] of Object.entries(allSectionMetadata)) {
    assert.ok(
      entry.metadata.ogImage && entry.metadata.ogImage.length > 0,
      `${route} ogImage가 비어 있습니다.`
    );
    assert.equal(
      entry.metadata.ogImage,
      entry.expectedOgImage,
      `${route} ogImage가 일치하지 않습니다.`
    );
    assert.equal(
      entry.metadata.canonical,
      entry.expectedCanonical,
      `${route} canonical이 일치하지 않습니다.`
    );
  }

  assert.deepEqual(allSectionMetadata['/mortgage-rates'].metadata.robots, {
    index: false,
    follow: false,
  });
  assert.equal(
    allSectionMetadata['/home-buying/apartments'].metadata.robots,
    undefined
  );
  assert.equal(
    allSectionMetadata['/home-buying/apartments/report'].metadata.robots,
    undefined
  );
  assert.ok(
    (allSectionMetadata['/home-buying/apartments'].metadata.keywords?.length ??
      0) >= 8
  );
  assert.ok(
    (allSectionMetadata['/home-buying/apartments/report'].metadata.keywords
      ?.length ?? 0) >= 8
  );
});
