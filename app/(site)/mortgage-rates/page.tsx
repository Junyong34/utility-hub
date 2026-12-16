import type { Metadata } from 'next';

import { allowsFixtureScenarioOverride } from '@/config/runtime/verification.server';
import { Breadcrumb, JsonLdMultiple } from '@/components/seo';
import {
  SITE_CONFIG,
  createPageStructuredData,
  generateMetadata as createMetadata,
} from '@/lib/seo';
import { createMortgageRatesMetadataInput } from '@/lib/seo/site-section-seo';
import {
  BankRateExplorer,
  MarketRateSparkline,
} from '@/modules/mortgage-rates/client';
import {
  loadMortgageRatesSnapshot,
  resolveFixtureScenario,
} from '@/modules/mortgage-rates/server';
import { MortgageRatesView } from '@/modules/mortgage-rates/ui';
import { getToolGroupWithTools } from '@/modules/tools/catalog/public';
import { ToolGroupCards } from '@/modules/tools/catalog/ui';
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

// 신선도는 렌더링한 날(한국 시간) 기준으로 계산하므로 주기적으로 다시 만든다.
// 정적 페이지여야 메뉴에서 미리 받아 클릭 즉시 열린다.
export const revalidate = 3600;

const PAGE_PATH = '/mortgage-rates';
const PAGE_TITLE = '금리';
const PAGE_DESCRIPTION =
  '은행별 주택담보대출·전세자금대출 공시 금리와 시장 금리 지표를 확인하세요.';

// 자동 수집까지 검증한 뒤 index로 바꾸고 사이트맵에 넣는다.
export const metadata: Metadata = createMetadata(
  createMortgageRatesMetadataInput(SITE_CONFIG.url)
);

const LOANS_RATES_GROUP = getToolGroupWithTools('loans-rates');

interface MortgageRatesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function MortgageRatesPage({
  searchParams,
}: MortgageRatesPageProps) {
  // `?scenario=normal|delayed|missing-gap`는 개발·테스트 실행에서만 반영된다.
  const allowOverride = allowsFixtureScenarioOverride();
  const scenario = resolveFixtureScenario(
    allowOverride ? (await searchParams).scenario : undefined,
    allowOverride
  );
  const snapshot = await loadMortgageRatesSnapshot({ scenario });

  const { webPage, breadcrumb } = createPageStructuredData({
    name: PAGE_TITLE,
    path: PAGE_PATH,
    description: PAGE_DESCRIPTION,
    breadcrumbs: [{ name: '홈', url: '/' }, { name: PAGE_TITLE }],
  });

  return (
    <>
      <JsonLdMultiple data={[webPage, breadcrumb]} />
      <PaperPageShell className="pt-4 pb-16 sm:pt-6 sm:pb-24 md:pt-24 xl:pt-28">
        <div className={pageContainerClassName('wide', 'mb-3 sm:mb-4')}>
          <Breadcrumb items={[{ name: PAGE_TITLE }]} />
        </div>

        <MortgageRatesView
          snapshot={snapshot}
          bankRates={
            <BankRateExplorer
              tables={{
                mortgage: snapshot.bankDisclosures,
                jeonse: snapshot.jeonseDisclosures,
              }}
            />
          }
          renderTrend={({ indicator, observations, missingRanges }) => (
            <MarketRateSparkline
              observations={observations}
              missingRanges={missingRanges}
              ariaLabel={`${indicator.name} 최근 추이 선 그래프. 관측값이 없는 날은 선을 잇지 않습니다.`}
            />
          )}
        />
        <div className={pageContainerClassName('wide', 'mt-10 lg:mt-12')}>
          <ToolGroupCards
            group={LOANS_RATES_GROUP}
            headingId="loans-rates-tools-title"
          />
        </div>
      </PaperPageShell>
    </>
  );
}
