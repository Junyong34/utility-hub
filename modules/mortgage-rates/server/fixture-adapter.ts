import type { IsoDate, MortgageRatesSnapshot } from '../domain/contract.ts';
import { deriveBankDisclosureTable } from '../domain/disclosures.ts';
import { DISCLOSURE_BASIS } from '../domain/finlife.ts';
import { deriveMarketSeries } from '../domain/observations.ts';
import {
  FIXTURE_DISCLOSURE_SOURCE,
  FIXTURE_SCENARIOS,
  buildFixtureRawData,
} from './fixtures.ts';
import type { FixtureScenario } from './fixtures.ts';

/** 화면 상태(정상·지연·결측) 검증용 스냅샷 */
export function buildFixtureSnapshot(
  scenario: FixtureScenario,
  today: IsoDate
): MortgageRatesSnapshot {
  const raw = buildFixtureRawData(scenario, today);

  return {
    isSampleData: true,
    today,
    market: raw.market.map(series => deriveMarketSeries(series, today)),
    bankDisclosures: deriveBankDisclosureTable(
      raw.disclosures,
      FIXTURE_DISCLOSURE_SOURCE,
      today,
      DISCLOSURE_BASIS.mortgage
    ),
    jeonseDisclosures: deriveBankDisclosureTable(
      raw.jeonseDisclosures,
      FIXTURE_DISCLOSURE_SOURCE,
      today,
      DISCLOSURE_BASIS.jeonse
    ),
  };
}

/**
 * URL 등 외부 입력에서 검증용 시나리오를 고른다. 없거나 모르는 값이면 null이고,
 * `allowOverride`가 false(운영 환경)이면 입력과 무관하게 null이다.
 */
export function resolveFixtureScenario(
  input: string | string[] | undefined,
  allowOverride: boolean
): FixtureScenario | null {
  if (!allowOverride) {
    return null;
  }

  const value = Array.isArray(input) ? input[0] : input;

  return FIXTURE_SCENARIOS.find(scenario => scenario === value) ?? null;
}
