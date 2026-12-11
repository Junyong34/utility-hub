import { useMemo } from 'react';
import { useQueryStates } from 'nuqs';
import {
  DEFAULT_BROKERAGE_FEE_QUERY,
  calculateBrokerageSummary,
  parseAmountText,
  type BrokerageFeeQuery,
  type BrokerageSummaryInput,
} from '../public.ts';
import { BROKERAGE_FEE_QUERY_PARSERS } from './parsers.ts';

function toInput(query: BrokerageFeeQuery): BrokerageSummaryInput {
  if (query.dealType === 'monthly') {
    return {
      dealType: 'monthly',
      deposit: parseAmountText(query.deposit),
      monthlyRent: parseAmountText(query.monthlyRent),
      taxType: query.taxType,
    };
  }

  return {
    dealType: query.dealType,
    amount: parseAmountText(query.amount),
    taxType: query.taxType,
  };
}

export function useBrokerageFeeCalculator() {
  const [query, setQuery] = useQueryStates(BROKERAGE_FEE_QUERY_PARSERS, {
    history: 'replace',
  });

  const result = useMemo(
    () => calculateBrokerageSummary(toInput(query)),
    [query]
  );

  return {
    query,
    result,
    update: (patch: Partial<BrokerageFeeQuery>) => setQuery(patch),
    reset: () => setQuery(DEFAULT_BROKERAGE_FEE_QUERY),
  };
}
