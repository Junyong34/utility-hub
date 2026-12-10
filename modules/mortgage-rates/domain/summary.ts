import type {
  MarketRateSeries,
  MortgageRateSummary,
  MortgageRateSummaryItem,
  MortgageRatesSnapshot,
} from './contract.ts';
import { worstFreshness } from './freshness.ts';

function toSummaryItem(series: MarketRateSeries): MortgageRateSummaryItem {
  return {
    maturity: series.maturity,
    label: series.maturityLabel,
    value: series.latestValue,
    changeBp: series.changeBp,
    asOf: series.asOf,
    freshness: series.freshness,
  };
}

/** 홈 "금리 요약" 카드에 필요한 두 만기 최신 값·기준일·상태 */
export function selectMortgageRateSummary(
  snapshot: MortgageRatesSnapshot
): MortgageRateSummary {
  const { short, long } = snapshot.market;
  const asOfDates = [short.asOf, long.asOf].filter(
    (date): date is string => date !== null
  );

  return {
    isSampleData: snapshot.isSampleData,
    items: [toSummaryItem(short), toSummaryItem(long)],
    freshness: worstFreshness([short.freshness, long.freshness]),
    asOf: asOfDates.length ? asOfDates.sort()[0] : null,
    sourceName: short.source.name,
  };
}
