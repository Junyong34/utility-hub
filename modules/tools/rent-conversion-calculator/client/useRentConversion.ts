import { useMemo } from 'react';
import { useQueryStates } from 'nuqs';
import {
  DEFAULT_RENT_CONVERSION_QUERY,
  LEGAL_CAP_PERCENT,
  calculateRentConversion,
  parseAmountText,
  parseRateText,
  type RentConversionInput,
  type RentConversionQuery,
} from '../public.ts';
import { RENT_CONVERSION_QUERY_PARSERS } from './parsers.ts';

function toInput(query: RentConversionQuery): RentConversionInput {
  const ratePercent = parseRateText(query.rate);

  switch (query.mode) {
    case 'to-rent':
      return {
        mode: query.mode,
        ratePercent,
        jeonse: parseAmountText(query.jeonse),
        keep: parseAmountText(query.keep),
      };
    case 'to-jeonse':
      return {
        mode: query.mode,
        ratePercent,
        deposit: parseAmountText(query.deposit),
        rent: parseAmountText(query.rent),
      };
    case 'adjust':
      return {
        mode: query.mode,
        ratePercent,
        deposit: parseAmountText(query.deposit),
        rent: parseAmountText(query.rent),
        change: query.change,
        amount: parseAmountText(query.amount),
      };
  }
}

export function useRentConversion() {
  const [query, setQuery] = useQueryStates(RENT_CONVERSION_QUERY_PARSERS, {
    history: 'replace',
  });

  const result = useMemo(
    () => calculateRentConversion(toInput(query), LEGAL_CAP_PERCENT),
    [query]
  );

  return {
    query,
    result,
    update: (patch: Partial<RentConversionQuery>) => setQuery(patch),
    reset: () => setQuery(DEFAULT_RENT_CONVERSION_QUERY),
  };
}
