import type { Metadata } from 'next';
import { getAllPosts } from '@/lib/blog/posts';
import { generateMetadata as createMetadata, SITE_CONFIG } from '@/lib/seo';
import { createHomeMetadataInput } from '@/lib/seo/site-section-seo';
import { PlannerResumeCard } from '@/modules/home/client';
import {
  HOME_FEATURED_TOOL_HINTS,
  HOME_FEATURED_TOOL_IDS,
  selectByIds,
  selectHomeGuides,
} from '@/modules/home/public';
import { HousingHomeScreen, type HomeFeaturedTool } from '@/modules/home/ui';
import { loadMortgageRateSummary } from '@/modules/mortgage-rates/server';
import { listToolItems } from '@/modules/tools/catalog/public';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

// 금리 요약의 갱신 상태는 렌더링한 날 기준으로 계산하므로 주기적으로 다시 만든다.
export const revalidate = 3600;

export const metadata: Metadata = createMetadata(
  createHomeMetadataInput(SITE_CONFIG.url)
);

export default async function Page() {
  const rateSummary = await loadMortgageRateSummary();
  const tools: HomeFeaturedTool[] = selectByIds(
    listToolItems(),
    HOME_FEATURED_TOOL_IDS
  ).map(tool => ({
    id: tool.id,
    name: tool.name,
    href: tool.href,
    iconName: tool.iconName,
    hint: HOME_FEATURED_TOOL_HINTS[
      tool.id as (typeof HOME_FEATURED_TOOL_IDS)[number]
    ],
  }));
  const guides = selectHomeGuides(getAllPosts());

  return (
    <PaperPageShell>
      <HousingHomeScreen
        rateSummary={rateSummary}
        tools={tools}
        guides={guides}
        plannerResume={<PlannerResumeCard />}
      />
    </PaperPageShell>
  );
}
