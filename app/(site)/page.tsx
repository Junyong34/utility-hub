import type { Metadata } from 'next';
import { allowsFixtureScenarioOverride } from '@/config/runtime/verification.server';
import { JsonLdMultiple } from '@/components/seo';
import { getAllPosts } from '@/lib/blog/posts';
import {
  createWebPageSchema,
  generateMetadata as createMetadata,
  SITE_CONFIG,
} from '@/lib/seo';
import { createHomeMetadataInput } from '@/lib/seo/site-section-seo';
import { ApartmentHeroMap } from '@/modules/apartments/client';
import { getApartmentPilotSummary } from '@/modules/apartments/server';
import {
  HomeHeroCalculator,
  HomeStageSelector,
  PlannerResumeCard,
} from '@/modules/home/client';
import {
  selectHomeGuides,
  selectHomeStageOptions,
  selectStageRepresentativeToolGroups,
} from '@/modules/home/public';
import {
  ApartmentMapSchematicPreview,
  HousingHomeScreen,
} from '@/modules/home/ui';
import { loadMortgageRateSummary } from '@/modules/mortgage-rates/server';
import {
  isValidToolId,
  listToolsByGroup,
} from '@/modules/tools/catalog/public';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

// 금리 요약의 갱신 상태는 렌더링한 날 기준으로 계산하므로 주기적으로 다시 만든다.
export const revalidate = 3600;

const HOME_METADATA_INPUT = createHomeMetadataInput(SITE_CONFIG.url);

export const metadata: Metadata = createMetadata(HOME_METADATA_INPUT);

interface HomePageProps {
  searchParams?: Promise<{ dataset?: string | string[] }>;
}

export default async function Page({ searchParams }: HomePageProps) {
  const allowOverride = allowsFixtureScenarioOverride();
  const resolvedSearchParams =
    allowOverride && searchParams ? await searchParams : undefined;
  const rawDataset = resolvedSearchParams?.dataset;
  const datasetMode = Array.isArray(rawDataset) ? rawDataset[0] : rawDataset;

  const [rateSummary, apartmentPilot] = await Promise.all([
    loadMortgageRateSummary(),
    getApartmentPilotSummary(
      datasetMode === 'unavailable'
        ? { forceUnavailable: true }
        : datasetMode === 'sample'
          ? { preferSampleData: true }
          : {}
    ),
  ]);
  const hasMortgageLimitCalculator = isValidToolId('mortgage-limit-calculator');
  const stageToolGroups =
    selectStageRepresentativeToolGroups(listToolsByGroup());
  const posts = getAllPosts();
  const stages = selectHomeStageOptions(posts, { hasMortgageLimitCalculator });
  const guides = selectHomeGuides(posts);
  const webPageSchema = createWebPageSchema({
    name: HOME_METADATA_INPUT.title,
    path: '',
    description: HOME_METADATA_INPUT.description,
  });

  return (
    <>
      <JsonLdMultiple data={[webPageSchema]} />
      <PaperPageShell>
        <HousingHomeScreen
          rateSummary={rateSummary}
          stageToolGroups={stageToolGroups}
          guides={guides}
          plannerResume={<PlannerResumeCard />}
          apartmentPilot={apartmentPilot}
          heroMap={
            apartmentPilot.mapComplexes.length ? (
              <ApartmentHeroMap
                complexes={apartmentPilot.mapComplexes}
                fallbackPreview={
                  <ApartmentMapSchematicPreview summary={apartmentPilot} />
                }
              />
            ) : null
          }
          heroCalculator={
            <HomeHeroCalculator
              hasMortgageLimitCalculator={hasMortgageLimitCalculator}
            />
          }
          stageSelector={<HomeStageSelector stages={stages} />}
        />
      </PaperPageShell>
    </>
  );
}
