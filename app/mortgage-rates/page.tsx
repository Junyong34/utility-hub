import type { Metadata } from 'next';

import { allowsFixtureScenarioOverride } from '@/config/runtime/verification.server';
import { SITE_CONFIG, generateMetadata as createMetadata } from '@/lib/seo';
import {
  BankRateExplorer,
  MarketRateSparkline,
} from '@/modules/mortgage-rates/client';
import { MORTGAGE_RATES_PATH } from '@/modules/mortgage-rates/public';
import {
  loadMortgageRatesSnapshot,
  resolveFixtureScenario,
} from '@/modules/mortgage-rates/server';
import { MortgageRatesView } from '@/modules/mortgage-rates/ui';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

// 신선도는 요청한 날(한국 시간) 기준으로 계산하므로 매 요청마다 렌더링한다.
export const dynamic = 'force-dynamic';

// 자동 수집까지 검증한 뒤 index로 바꾸고 사이트맵에 넣는다.
export const metadata: Metadata = createMetadata({
  title: '은행별 주택담보대출·전세자금대출 금리 - 공시 최저·최고금리',
  description:
    '은행별 주택담보대출과 전세자금대출의 고정·변동 공시 최저·최고금리를 공시월과 출처와 함께 보여줍니다.',
  keywords: [
    '주택담보대출 금리',
    '주담대 금리',
    '전세자금대출 금리',
    '전세대출 금리',
  ],
  canonical: `${SITE_CONFIG.url}${MORTGAGE_RATES_PATH}`,
  robots: { index: false, follow: false },
});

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

  return (
    <PaperPageShell>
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
    </PaperPageShell>
  );
}
