import { ApartmentExploreWorkspace } from '@/modules/apartments/client';
import { searchApartments } from '@/modules/apartments/server';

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

  const initialSearch = await searchApartments({
    query: '',
    preferSampleData,
  });

  return <ApartmentExploreWorkspace initialSearch={initialSearch} />;
}
