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
import { getApartmentPilotSummary } from '@/modules/apartments/server';
import {
  HomeApartmentAndCostBridge,
  HomeHeroBackdrop,
  PlannerResumeCard,
  PriceInputJumpButton,
} from '@/modules/home/client';
import {
  HOME_CURATED_GUIDE_KEYS,
  HOME_MORE_TOOL_IDS,
  selectByIds,
  selectHomeGuides,
} from '@/modules/home/public';
import { HousingHomeScreen } from '@/modules/home/ui';
import { loadMortgageRateSummary } from '@/modules/mortgage-rates/server';
import { JourneyQuickStart } from '@/modules/purchase-journey/client';
import { isValidToolId, listToolItems } from '@/modules/tools/catalog/public';
import { HomeLoanPreviewCard } from '@/modules/tools/loan-calculator/client';
import { HomeMovingTruckCard } from '@/modules/tools/moving-truck-calculator/client';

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
  const moreTools = selectByIds(listToolItems(), HOME_MORE_TOOL_IDS).map(
    tool => ({
      id: tool.id,
      name: tool.name,
      href: tool.href,
      iconName: tool.iconName,
    })
  );
  const guides = selectHomeGuides(getAllPosts(), HOME_CURATED_GUIDE_KEYS, 2);
  const webPageSchema = createWebPageSchema({
    name: HOME_METADATA_INPUT.title,
    path: '',
    description: HOME_METADATA_INPUT.description,
  });

  return (
    <>
      <JsonLdMultiple data={[webPageSchema]} />
      <HousingHomeScreen
        heroBackdrop={<HomeHeroBackdrop />}
        plannerResume={<PlannerResumeCard />}
        journey={
          <JourneyQuickStart
            secondaryAction={
              <PriceInputJumpButton
                targetSectionId="home-section-cost"
                inputId="home-hero-sale-price"
                variant="hero-pill"
              />
            }
          />
        }
        apartmentsAndCost={
          <HomeApartmentAndCostBridge
            apartmentPilot={apartmentPilot}
            hasMortgageLimitCalculator={hasMortgageLimitCalculator}
          />
        }
        loanSection={<HomeLoanPreviewCard rateSummary={rateSummary} />}
        movingSection={<HomeMovingTruckCard />}
        moreTools={moreTools}
        guides={guides}
      />
    </>
  );
}
