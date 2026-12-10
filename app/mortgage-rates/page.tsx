import type { Metadata } from 'next';

import { allowsFixtureScenarioOverride } from '@/config/runtime/verification.server';
import { SITE_CONFIG, generateMetadata as createMetadata } from '@/lib/seo';
import { MarketRateTrendChart } from '@/modules/mortgage-rates/client';
import {
  MORTGAGE_RATES_PATH,
  buildMarketChartRows,
  findChartGapRanges,
} from '@/modules/mortgage-rates/public';
import {
  loadMortgageRatesSnapshot,
  resolveFixtureScenario,
} from '@/modules/mortgage-rates/server';
import { MortgageRatesView } from '@/modules/mortgage-rates/ui';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

// 신선도는 요청한 날(한국 시간) 기준으로 계산하므로 매 요청마다 렌더링한다.
export const dynamic = 'force-dynamic';

// 예시 데이터만 있는 동안에는 검색 노출을 막는다. 실데이터 연결·검증 후 index로 바꾼다.
export const metadata: Metadata = createMetadata({
  title: '주택담보대출 금리 - 금융채 6개월·5년 추이와 은행별 공시 금리',
  description:
    '주택담보대출 금리의 기준이 되는 금융채 6개월물·5년물의 최신 값과 추이, 은행별 공시 최저·최고금리를 출처와 기준일과 함께 보여줍니다.',
  keywords: ['주택담보대출 금리', '주담대 금리', '금융채 금리', '은행채 5년'],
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
  const { short, long } = snapshot.market;
  const rows = buildMarketChartRows(short.observations, long.observations);

  return (
    <PaperPageShell>
      <MortgageRatesView
        snapshot={snapshot}
        trendChart={
          <MarketRateTrendChart
            rows={rows}
            missingRanges={findChartGapRanges(rows)}
            shortLabel={short.maturityLabel}
            longLabel={long.maturityLabel}
            ariaLabel={`${short.maturityLabel}과 ${long.maturityLabel} 추이 선 그래프${
              snapshot.isSampleData ? '(예시 데이터)' : ''
            }. 관측값이 없는 날은 선을 잇지 않습니다.`}
          />
        }
      />
    </PaperPageShell>
  );
}
