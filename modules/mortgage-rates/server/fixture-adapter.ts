import type { MortgageRatesSnapshot } from '../domain/contract.ts';
import { deriveBankDisclosureTable } from '../domain/disclosures.ts';
import { toKstIsoDate } from '../domain/freshness.ts';
import { deriveMarketSeries } from '../domain/observations.ts';
import { selectMortgageRateSummary } from '../domain/summary.ts';
import type { MortgageRateSummary } from '../domain/contract.ts';
import {
  DEFAULT_FIXTURE_SCENARIO,
  FIXTURE_DISCLOSURE_SOURCE,
  FIXTURE_SCENARIOS,
  buildFixtureRawData,
} from './fixtures.ts';
import type { FixtureScenario } from './fixtures.ts';

export interface LoadMortgageRatesOptions {
  scenario?: FixtureScenario;
  /** 시계 경계. 테스트에서 고정 시각을 넘긴다. */
  now?: Date;
}

/**
 * 주택담보대출 금리 화면용 스냅샷을 반환한다.
 *
 * 공급처가 계약되기 전이라 외부 API를 부르지 않고 fixture만 사용한다.
 * 실데이터를 연결할 때도 이 함수의 반환 형태(`MortgageRatesSnapshot`)는 유지하고
 * 원자료 수집 부분만 교체한다.
 */
export async function loadMortgageRatesSnapshot(
  options: LoadMortgageRatesOptions = {}
): Promise<MortgageRatesSnapshot> {
  const scenario = options.scenario ?? DEFAULT_FIXTURE_SCENARIO;
  const today = toKstIsoDate(options.now ?? new Date());
  const raw = buildFixtureRawData(scenario, today);

  return {
    isSampleData: true,
    today,
    market: {
      short: deriveMarketSeries(raw.short, today),
      long: deriveMarketSeries(raw.long, today),
    },
    bankDisclosures: deriveBankDisclosureTable(
      raw.disclosures,
      FIXTURE_DISCLOSURE_SOURCE,
      today
    ),
  };
}

/** 홈 "금리 요약" 카드용: 두 만기 최신 값·기준일·갱신 상태 */
export async function loadMortgageRateSummary(
  options: LoadMortgageRatesOptions = {}
): Promise<MortgageRateSummary> {
  return selectMortgageRateSummary(await loadMortgageRatesSnapshot(options));
}

/**
 * URL 등 외부 입력에서 검증용 시나리오를 고른다.
 * `allowOverride`가 false(운영 환경)이면 입력과 무관하게 기본 시나리오다.
 */
export function resolveFixtureScenario(
  input: string | string[] | undefined,
  allowOverride: boolean
): FixtureScenario {
  if (!allowOverride) {
    return DEFAULT_FIXTURE_SCENARIO;
  }

  const value = Array.isArray(input) ? input[0] : input;

  return (
    FIXTURE_SCENARIOS.find(scenario => scenario === value) ??
    DEFAULT_FIXTURE_SCENARIO
  );
}
