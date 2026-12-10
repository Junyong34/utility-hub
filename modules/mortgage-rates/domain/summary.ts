import { combineRateRanges } from './comparison.ts';
import { DEFAULT_REPAYMENT_TYPE } from './contract.ts';
import type {
  BankDisclosureTable,
  DisclosureRangeSummary,
  LoanKind,
  MarketRateSeries,
  MarketRateSummary,
  MortgageRateSummary,
  MortgageRateSummaryItem,
  MortgageRatesSnapshot,
} from './contract.ts';
import { worstFreshness } from './freshness.ts';

function toSummaryItem(series: MarketRateSeries): MortgageRateSummaryItem {
  return {
    id: series.indicator.id,
    label: series.indicator.name,
    value: series.latestValue,
    changeBp: series.changeBp,
    asOf: series.asOf,
    freshness: series.freshness,
  };
}

/** 지표별 최신 값·기준일·상태 */
export function summarizeMarketRates(
  market: readonly MarketRateSeries[]
): MarketRateSummary {
  const asOfDates = market
    .map(({ asOf }) => asOf)
    .filter((date): date is string => date !== null);

  return {
    items: market.map(toSummaryItem),
    freshness: worstFreshness(market.map(({ freshness }) => freshness)),
    asOf: asOfDates.length ? asOfDates.sort()[0] : null,
    sourceName: market[0].source.name,
  };
}

function summarizeDisclosures(
  id: LoanKind,
  label: string,
  { rows, latestDisclosureMonth }: BankDisclosureTable
): DisclosureRangeSummary {
  const repaymentType = DEFAULT_REPAYMENT_TYPE[id];
  const rates = rows.filter(row => row.repaymentType === repaymentType);

  return {
    id,
    label,
    repaymentType,
    bankCount: new Set(rates.map(row => row.bankCode)).size,
    range: combineRateRanges(rates),
    latestDisclosureMonth,
  };
}

/** 홈 "금리 요약" 카드에 필요한 시장 지표와 은행 공시 범위 */
export function selectMortgageRateSummary({
  isSampleData,
  market,
  bankDisclosures,
  jeonseDisclosures,
}: MortgageRatesSnapshot): MortgageRateSummary {
  return {
    isSampleData,
    market: market && summarizeMarketRates(market),
    disclosures: {
      items: [
        summarizeDisclosures('mortgage', '주택담보대출', bankDisclosures),
        summarizeDisclosures('jeonse', '전세자금대출', jeonseDisclosures),
      ],
      freshness: worstFreshness([
        bankDisclosures.freshness,
        jeonseDisclosures.freshness,
      ]),
      sourceName: bankDisclosures.source.name,
    },
  };
}
