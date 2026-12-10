import bankDisclosures from '../../../data/mortgage-rates/bank-disclosures.json' with { type: 'json' };
import marketSeries from '../../../data/mortgage-rates/market-series.json' with { type: 'json' };
import type {
  MortgageRateSummary,
  MortgageRatesSnapshot,
} from '../domain/contract.ts';
import type { CollectedMarketSeries } from '../domain/ecos.ts';
import type { DisclosedRatesByLoan } from '../domain/finlife.ts';
import { toKstIsoDate } from '../domain/freshness.ts';
import { selectMortgageRateSummary } from '../domain/summary.ts';
import { buildCollectedSnapshot } from './collected-adapter.ts';
import { buildFixtureSnapshot } from './fixture-adapter.ts';
import type { FixtureScenario } from './fixtures.ts';

export interface LoadMortgageRatesOptions {
  /** 검증용 예시 시나리오. 없으면 수집한 실제 자료를 쓴다. */
  scenario?: FixtureScenario | null;
  /** 시계 경계. 테스트에서 고정 시각을 넘긴다. */
  now?: Date;
}

/** 대출 금리 화면용 스냅샷. 요청 중에 외부 API를 부르지 않는다. */
export async function loadMortgageRatesSnapshot({
  scenario,
  now = new Date(),
}: LoadMortgageRatesOptions = {}): Promise<MortgageRatesSnapshot> {
  const today = toKstIsoDate(now);

  return scenario
    ? buildFixtureSnapshot(scenario, today)
    : buildCollectedSnapshot(
        {
          disclosures: bankDisclosures as DisclosedRatesByLoan,
          market: marketSeries as CollectedMarketSeries,
        },
        today
      );
}

/** 홈 "금리 요약" 카드용 */
export async function loadMortgageRateSummary(
  options: LoadMortgageRatesOptions = {}
): Promise<MortgageRateSummary> {
  return selectMortgageRateSummary(await loadMortgageRatesSnapshot(options));
}
