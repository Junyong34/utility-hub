import { ApartmentExploreWorkspace } from '@/modules/apartments/client';
import { DEFAULT_DISTRICT_CODE } from '@/modules/apartments/public';
import {
  listApartmentDistricts,
  searchApartments,
} from '@/modules/apartments/server';

export const dynamic = 'force-dynamic';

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

  return (
    <ApartmentExploreWorkspace
      initialSearch={initialSearch}
      initialDistrictCode={districtCode}
      districts={districts}
    />
  );
}
