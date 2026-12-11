'use client';

import { useMemo } from 'react';
import { useQueryStates } from 'nuqs';
import {
  calculateAcquisitionTaxBreakdown,
  type AcquisitionTaxInput,
} from '../public.ts';
import {
  ACQUISITION_TAX_QUERY_PARSERS,
  DEFAULT_ACQUISITION_TAX_QUERY,
  parseSalePriceText,
  type AcquisitionTaxQuery,
} from './parsers.ts';

function toAcquisitionTaxInput(
  query: AcquisitionTaxQuery
): AcquisitionTaxInput {
  return {
    salePrice: parseSalePriceText(query.salePrice),
    regionCode: query.regionCode,
    isOver85m2: query.isOver85m2,
    housesAfter: query.housesAfter,
    isFirstTime: query.housesAfter === '1' && query.isFirstTime,
    isTempTwoHouse: query.housesAfter === '2' && query.isTempTwoHouse,
    acquisitionDate: query.acquisitionDate || undefined,
    registrationDate: query.registrationDate || undefined,
  };
}

export function useAcquisitionTax() {
  const [query, setQuery] = useQueryStates(ACQUISITION_TAX_QUERY_PARSERS, {
    history: 'replace',
  });

  const input = useMemo(() => toAcquisitionTaxInput(query), [query]);

  const result = useMemo(
    () => calculateAcquisitionTaxBreakdown(input),
    [input]
  );

  const update = (patch: Partial<AcquisitionTaxQuery>) => {
    const nextPatch: Partial<AcquisitionTaxQuery> = { ...patch };

    if (patch.housesAfter !== undefined) {
      if (patch.housesAfter !== '1' && patch.isFirstTime === undefined) {
        nextPatch.isFirstTime = false;
      }
      if (patch.housesAfter !== '2' && patch.isTempTwoHouse === undefined) {
        nextPatch.isTempTwoHouse = false;
      }
    }

    setQuery(nextPatch);
  };

  const reset = () => setQuery(DEFAULT_ACQUISITION_TAX_QUERY);

  return {
    query,
    input,
    result,
    update,
    reset,
  };
}
