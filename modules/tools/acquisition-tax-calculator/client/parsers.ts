import { createParser, parseAsBoolean, parseAsStringLiteral } from 'nuqs';
import { resolveHousingRegion } from '../../../housing-region/public.ts';
import {
  HOUSES_AFTER_OPTIONS,
  isValidIsoDateString,
  type HousesAfterPurchase,
} from '../public.ts';

/** 매매가 입력은 11자리(999억 원대)까지 받는다. */
export const MAX_SALE_PRICE = 99_999_999_999;
const SALE_PRICE_TEXT_PATTERN = /^\d{0,11}$/;

/** 금액 입력칸에서 숫자만 남긴다. */
export function sanitizeSalePriceText(raw: string): string {
  return raw
    .replace(/\D/g, '')
    .replace(/^0+(?=\d)/, '')
    .slice(0, 11);
}

export function isSalePriceText(value: string): boolean {
  return SALE_PRICE_TEXT_PATTERN.test(value);
}

export function parseSalePriceText(value: string): number {
  if (!value || !isSalePriceText(value)) {
    return 0;
  }
  return Number(value);
}

export interface AcquisitionTaxQuery {
  salePrice: string;
  regionCode: string;
  isOver85m2: boolean;
  housesAfter: HousesAfterPurchase;
  isFirstTime: boolean;
  isTempTwoHouse: boolean;
  paidBeforeLandPermit?: boolean;
  acquisitionDate: string;
  registrationDate: string;
}

export const DEFAULT_ACQUISITION_TAX_QUERY: AcquisitionTaxQuery = {
  salePrice: '600000000',
  regionCode: '11680',
  isOver85m2: false,
  housesAfter: '1',
  isFirstTime: false,
  isTempTwoHouse: false,
  acquisitionDate: '',
  registrationDate: '',
};

const salePriceParser = createParser<string>({
  parse: (value: string) => (isSalePriceText(value) ? value : null),
  serialize: (value: string) => value,
}).withDefault(DEFAULT_ACQUISITION_TAX_QUERY.salePrice);

const regionCodeParser = createParser<string>({
  parse: (value: string) => (resolveHousingRegion(value) ? value : null),
  serialize: (value: string) => value,
}).withDefault(DEFAULT_ACQUISITION_TAX_QUERY.regionCode);

const isoDateParser = createParser<string>({
  parse: (value: string) => {
    if (value === '') {
      return '';
    }
    return isValidIsoDateString(value) ? value : null;
  },
  serialize: (value: string) => value,
}).withDefault('');

export const ACQUISITION_TAX_QUERY_PARSERS = {
  salePrice: salePriceParser,
  regionCode: regionCodeParser,
  isOver85m2: parseAsBoolean.withDefault(
    DEFAULT_ACQUISITION_TAX_QUERY.isOver85m2
  ),
  housesAfter: parseAsStringLiteral(HOUSES_AFTER_OPTIONS).withDefault(
    DEFAULT_ACQUISITION_TAX_QUERY.housesAfter
  ),
  isFirstTime: parseAsBoolean.withDefault(
    DEFAULT_ACQUISITION_TAX_QUERY.isFirstTime
  ),
  isTempTwoHouse: parseAsBoolean.withDefault(
    DEFAULT_ACQUISITION_TAX_QUERY.isTempTwoHouse
  ),
  acquisitionDate: isoDateParser,
  registrationDate: isoDateParser,
} as const;

export const ACQUISITION_TAX_QUERY_KEYS = Object.keys(
  ACQUISITION_TAX_QUERY_PARSERS
) as (keyof typeof ACQUISITION_TAX_QUERY_PARSERS)[];

export function parseAcquisitionTaxFromSearchParams(
  searchParams: URLSearchParams
): {
  query: AcquisitionTaxQuery;
  explicitKeys: (keyof AcquisitionTaxQuery)[];
} {
  const query: AcquisitionTaxQuery = { ...DEFAULT_ACQUISITION_TAX_QUERY };
  const explicitKeys: (keyof AcquisitionTaxQuery)[] = [];

  for (const key of ACQUISITION_TAX_QUERY_KEYS) {
    if (!searchParams.has(key)) continue;
    const raw = searchParams.get(key);
    const parser = ACQUISITION_TAX_QUERY_PARSERS[key];
    const parsed = parser.parseServerSide(raw ?? undefined);
    (query as unknown as Record<string, unknown>)[key] = parsed;
    explicitKeys.push(key);
  }

  return { query, explicitKeys };
}

const DEFAULT_SHARE_BASE_URL = '/tools/acquisition-tax-calculator';
const PLACEHOLDER_SHARE_ORIGIN = 'https://zento.invalid';

export function buildAcquisitionTaxShareUrl(
  query: AcquisitionTaxQuery,
  baseUrl: string = DEFAULT_SHARE_BASE_URL
): string {
  const isRelative = baseUrl.startsWith('/') && !baseUrl.startsWith('//');
  const url = isRelative
    ? new URL(baseUrl, PLACEHOLDER_SHARE_ORIGIN)
    : new URL(baseUrl);

  url.search = '';

  for (const key of ACQUISITION_TAX_QUERY_KEYS) {
    if (
      query.paidBeforeLandPermit &&
      (key === 'acquisitionDate' || key === 'registrationDate')
    ) {
      continue;
    }
    const value = query[key];
    if (value === DEFAULT_ACQUISITION_TAX_QUERY[key]) {
      continue;
    }
    const parser = ACQUISITION_TAX_QUERY_PARSERS[key];
    const serialized = (parser.serialize as (v: unknown) => string)(value);
    url.searchParams.set(key, serialized);
  }

  url.searchParams.set('share', '1');

  return isRelative
    ? `${url.pathname}${url.search}${url.hash}`
    : url.toString();
}
