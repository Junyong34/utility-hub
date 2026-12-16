import type { Metadata } from 'next';
import { JsonLdMultiple } from '@/components/seo';
import { SITE_CONFIG } from '@/config/site';
import {
  createPageStructuredData,
  generateMetadata as createMetadata,
} from '@/lib/seo';
import { createApartmentsExploreMetadataInput } from '@/lib/seo/site-section-seo';
import { ApartmentExploreWorkspace } from '@/modules/apartments/client';
import { DEFAULT_DISTRICT_CODE } from '@/modules/apartments/public';
import {
  listApartmentDistricts,
  searchApartments,
} from '@/modules/apartments/server';

export const dynamic = 'force-dynamic';

const PAGE_PATH = '/home-buying/apartments';
const APARTMENTS_METADATA = createApartmentsExploreMetadataInput(
  SITE_CONFIG.url
);

export const metadata: Metadata = createMetadata(APARTMENTS_METADATA);

interface ApartmentsExplorePageProps {
  searchParams?: Promise<{ dataset?: string | string[] }>;
}

export default async function ApartmentsExplorePage({
  searchParams,
}: ApartmentsExplorePageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const datasetParam = Array.isArray(resolvedSearchParams.dataset)
    ? resolvedSearchParams.dataset[0]
    : resolvedSearchParams.dataset;
  const preferSampleData = datasetParam === 'sample';

  const districts = listApartmentDistricts();
  const initialDistrict =
    districts.find(item => item.districtCode === DEFAULT_DISTRICT_CODE) ??
    districts[0];
  const districtCode = initialDistrict?.districtCode ?? DEFAULT_DISTRICT_CODE;

  const initialSearch = await searchApartments({
    query: '',
    districtCode: preferSampleData ? undefined : districtCode,
    preferSampleData,
  });

  const { webPage, breadcrumb } = createPageStructuredData({
    name: '아파트 단지 탐색',
    path: PAGE_PATH,
    description: APARTMENTS_METADATA.description,
    breadcrumbs: [
      { name: '홈', url: '/' },
      { name: '매매 준비', url: '/home-buying' },
      { name: '아파트 단지 탐색' },
    ],
  });

  const webApplication = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Zento 아파트 단지 탐색',
    description: APARTMENTS_METADATA.description,
    url: `${SITE_CONFIG.url}${PAGE_PATH}`,
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'Web Browser',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'KRW',
    },
    featureList: [
      '단지명·초성·지역 검색',
      '전용면적별 최근 12개월 실거래가 조회',
      '관리비·주변 교통·생활시설 확인',
      '매수가 기준 취득세·중개보수·필요 현금 간편 계산',
    ],
  };

  return (
    <>
      <JsonLdMultiple data={[webPage, breadcrumb, webApplication]} />
      <ApartmentExploreWorkspace
        initialSearch={initialSearch}
        initialDistrictCode={districtCode}
        districts={districts}
      />
    </>
  );
}
