import type { Metadata } from 'next';
import { JsonLdMultiple } from '@/components/seo';
import { getAllPosts } from '@/lib/blog/posts';
import {
  createWebPageSchema,
  generateMetadata as createMetadata,
  SITE_CONFIG,
} from '@/lib/seo';
import { createHomeMetadataInput } from '@/lib/seo/site-section-seo';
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
import { ApartmentMapPreviewCard, HousingHomeScreen } from '@/modules/home/ui';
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

export default async function Page() {
  const [rateSummary, apartmentPilot] = await Promise.all([
    loadMortgageRateSummary(),
    getApartmentPilotSummary(),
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
          heroCalculator={
            <HomeHeroCalculator
              hasMortgageLimitCalculator={hasMortgageLimitCalculator}
            />
          }
          apartmentMapPreview={
            apartmentPilot.mode !== 'unavailable' ? (
              <ApartmentMapPreviewCard summary={apartmentPilot} />
            ) : undefined
          }
          stageSelector={<HomeStageSelector stages={stages} />}
        />
      </PaperPageShell>
    </>
  );
}
