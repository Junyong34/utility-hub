import { createParser, parseAsStringLiteral } from 'nuqs';
import {
  AREA_UNITS,
  DEFAULT_EXCLUSIVE_AREA,
  PYEONG_PRICE_QUERY_KEYS,
  PYEONG_QUERY_KEYS,
  sanitizeAreaText,
  sanitizeWonText,
  type AreaUnit,
  type PriceBasis,
  type PriceMode,
} from '../public.ts';
import { PYEONG_PRICE_QUERY_PARSERS } from './price-parsers.ts';

const areaTextParser = createParser({
  parse: (value: string) => {
    const sanitized = sanitizeAreaText(value);
    return sanitized === '' ? null : sanitized;
  },
  serialize: (value: string) => value,
});

/**
 * 평수 계산기 URL 상태. 키 이름은 PYEONG_QUERY_KEYS와 같아야
 * 허브에서 만든 링크(buildPyeongCalculatorHref)가 그대로 복원된다.
 */
export const PYEONG_QUERY_PARSERS = {
  [PYEONG_QUERY_KEYS.unit]: parseAsStringLiteral(AREA_UNITS).withDefault('sqm'),
  [PYEONG_QUERY_KEYS.area]: areaTextParser.withDefault(DEFAULT_EXCLUSIVE_AREA),
  [PYEONG_QUERY_KEYS.supply]: areaTextParser.withDefault(''),
} as const;

export interface PyeongSessionState {
  unit: AreaUnit;
  area: string;
  supply: string;
  priceMode: PriceMode;
  price: string;
  pyeongPrice: string;
  basis: PriceBasis;
}

export const DEFAULT_PYEONG_SESSION_STATE: PyeongSessionState = {
  unit: 'sqm',
  area: DEFAULT_EXCLUSIVE_AREA,
  supply: '',
  priceMode: 'unit',
  price: '',
  pyeongPrice: '',
  basis: 'supply',
};

export const PYEONG_ALL_QUERY_KEYS = [
  PYEONG_QUERY_KEYS.unit,
  PYEONG_QUERY_KEYS.area,
  PYEONG_QUERY_KEYS.supply,
  PYEONG_PRICE_QUERY_KEYS.priceMode,
  PYEONG_PRICE_QUERY_KEYS.price,
  PYEONG_PRICE_QUERY_KEYS.pyeongPrice,
  PYEONG_PRICE_QUERY_KEYS.basis,
] as const;

export function parsePyeongFromSearchParams(searchParams: URLSearchParams): {
  state: PyeongSessionState;
  explicitKeys: (keyof PyeongSessionState)[];
} {
  const unit = PYEONG_QUERY_PARSERS.unit.parseServerSide(
    searchParams.get(PYEONG_QUERY_KEYS.unit) ?? undefined
  );
  const area = PYEONG_QUERY_PARSERS.area.parseServerSide(
    searchParams.get(PYEONG_QUERY_KEYS.area) ?? undefined
  );
  const supply = PYEONG_QUERY_PARSERS.supply.parseServerSide(
    searchParams.get(PYEONG_QUERY_KEYS.supply) ?? undefined
  );
  const priceMode = PYEONG_PRICE_QUERY_PARSERS.priceMode.parseServerSide(
    searchParams.get(PYEONG_PRICE_QUERY_KEYS.priceMode) ?? undefined
  );
  const price = sanitizeWonText(
    searchParams.get(PYEONG_PRICE_QUERY_KEYS.price) ?? ''
  );
  const pyeongPrice = sanitizeWonText(
    searchParams.get(PYEONG_PRICE_QUERY_KEYS.pyeongPrice) ?? ''
  );
  const basis = PYEONG_PRICE_QUERY_PARSERS.basis.parseServerSide(
    searchParams.get(PYEONG_PRICE_QUERY_KEYS.basis) ?? undefined
  );

  const explicitKeys: (keyof PyeongSessionState)[] = [];
  for (const key of PYEONG_ALL_QUERY_KEYS) {
    if (searchParams.has(key)) {
      explicitKeys.push(key as keyof PyeongSessionState);
    }
  }

  return {
    state: {
      unit,
      area,
      supply,
      priceMode,
      price,
      pyeongPrice,
      basis,
    },
    explicitKeys,
  };
}

const DEFAULT_SHARE_BASE_URL = '/tools/pyeong-calculator';
const PLACEHOLDER_SHARE_ORIGIN = 'https://zento.invalid';

export function buildPyeongShareUrl(
  state: PyeongSessionState,
  baseUrl: string = DEFAULT_SHARE_BASE_URL
): string {
  const isRelative = baseUrl.startsWith('/') && !baseUrl.startsWith('//');
  const url = isRelative
    ? new URL(baseUrl, PLACEHOLDER_SHARE_ORIGIN)
    : new URL(baseUrl);

  url.search = '';

  if (state.unit !== DEFAULT_PYEONG_SESSION_STATE.unit) {
    url.searchParams.set(PYEONG_QUERY_KEYS.unit, state.unit);
  }
  if (state.area !== DEFAULT_PYEONG_SESSION_STATE.area) {
    url.searchParams.set(PYEONG_QUERY_KEYS.area, state.area);
  }
  if (state.supply !== '') {
    url.searchParams.set(PYEONG_QUERY_KEYS.supply, state.supply);
  }
  if (state.priceMode !== DEFAULT_PYEONG_SESSION_STATE.priceMode) {
    url.searchParams.set(PYEONG_PRICE_QUERY_KEYS.priceMode, state.priceMode);
  }
  if (state.price !== '') {
    url.searchParams.set(PYEONG_PRICE_QUERY_KEYS.price, state.price);
  }
  if (state.pyeongPrice !== '') {
    url.searchParams.set(
      PYEONG_PRICE_QUERY_KEYS.pyeongPrice,
      state.pyeongPrice
    );
  }
  if (state.basis !== DEFAULT_PYEONG_SESSION_STATE.basis) {
    url.searchParams.set(PYEONG_PRICE_QUERY_KEYS.basis, state.basis);
  }

  url.searchParams.set('share', '1');

  return isRelative
    ? `${url.pathname}${url.search}${url.hash}`
    : url.toString();
}
