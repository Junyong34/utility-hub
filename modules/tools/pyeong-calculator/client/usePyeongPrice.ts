import { useQueryStates } from 'nuqs';
import {
  calculateTotalPrice,
  calculateUnitPrice,
  parseWonInput,
  sanitizeWonText,
  type PriceBasis,
  type PriceMode,
} from '../public.ts';
import { PYEONG_PRICE_QUERY_PARSERS } from './price-parsers.ts';

/** 기준별 면적(㎡, 반올림 전). 사용자가 입력하지 않은 면적은 null. */
export type AreaByBasis = Record<PriceBasis, number | null>;

export function usePyeongPrice(areas: AreaByBasis) {
  const [query, setQuery] = useQueryStates(PYEONG_PRICE_QUERY_PARSERS, {
    history: 'replace',
  });
  const { priceMode, basis } = query;
  const amountKey = priceMode === 'unit' ? 'price' : 'pyeongPrice';
  const amountText = query[amountKey];
  const amount = parseWonInput(amountText);
  const totalPrice =
    priceMode === 'unit' ? amount : calculateTotalPrice(amount, areas[basis]);

  return {
    priceMode,
    basis,
    amountText,
    amount,
    totalPrice,
    unitPrices: {
      supply: calculateUnitPrice(totalPrice, areas.supply),
      exclusive: calculateUnitPrice(totalPrice, areas.exclusive),
    },
    hasSharedPrice: query.price !== '' || query.pyeongPrice !== '',
    setPriceMode: (next: PriceMode) => setQuery({ priceMode: next }),
    setBasis: (next: PriceBasis) => setQuery({ basis: next }),
    setAmount: (raw: string) => setQuery({ [amountKey]: sanitizeWonText(raw) }),
    reset: () => setQuery(null),
  };
}
