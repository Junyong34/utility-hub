import { createParser, parseAsStringLiteral } from 'nuqs';
import {
  BROKERAGE_DEAL_TYPES,
  BROKERAGE_TAX_TYPES,
  DEFAULT_BROKERAGE_FEE_QUERY as DEFAULTS,
  isAmountText,
  type BrokerageFeeQuery,
} from '../public.ts';

// 빈 문자열은 사용자가 지운 상태라 그대로 두고, 형식이 깨진 값만 버린다.
const amountParser = createParser({
  parse: (value: string) => (isAmountText(value) ? value : null),
  serialize: (value: string) => value,
});

export const BROKERAGE_FEE_QUERY_PARSERS = {
  dealType: parseAsStringLiteral(BROKERAGE_DEAL_TYPES).withDefault(
    DEFAULTS.dealType
  ),
  amount: amountParser.withDefault(DEFAULTS.amount),
  deposit: amountParser.withDefault(DEFAULTS.deposit),
  monthlyRent: amountParser.withDefault(DEFAULTS.monthlyRent),
  taxType: parseAsStringLiteral(BROKERAGE_TAX_TYPES).withDefault(
    DEFAULTS.taxType
  ),
} as const;

export const BROKERAGE_FEE_QUERY_KEYS = Object.keys(
  BROKERAGE_FEE_QUERY_PARSERS
) as (keyof BrokerageFeeQuery)[];

export function parseBrokerageFeeFromSearchParams(
  searchParams: URLSearchParams
): {
  query: BrokerageFeeQuery;
  explicitKeys: (keyof BrokerageFeeQuery)[];
} {
  const query: BrokerageFeeQuery = { ...DEFAULTS };
  const explicitKeys: (keyof BrokerageFeeQuery)[] = [];

  for (const key of BROKERAGE_FEE_QUERY_KEYS) {
    if (!searchParams.has(key)) continue;
    const raw = searchParams.get(key);
    const parser = BROKERAGE_FEE_QUERY_PARSERS[key];
    const parsed = parser.parseServerSide(raw ?? undefined);
    (query as unknown as Record<string, unknown>)[key] = parsed;
    explicitKeys.push(key);
  }

  return { query, explicitKeys };
}

const DEFAULT_SHARE_BASE_URL = '/tools/brokerage-fee-calculator';
const PLACEHOLDER_SHARE_ORIGIN = 'https://zento.invalid';

export function buildBrokerageFeeShareUrl(
  query: BrokerageFeeQuery,
  baseUrl: string = DEFAULT_SHARE_BASE_URL
): string {
  const isRelative = baseUrl.startsWith('/') && !baseUrl.startsWith('//');
  const url = isRelative
    ? new URL(baseUrl, PLACEHOLDER_SHARE_ORIGIN)
    : new URL(baseUrl);

  url.search = '';

  if (query.dealType !== DEFAULTS.dealType) {
    url.searchParams.set('dealType', query.dealType);
  }
  if (query.dealType === 'monthly') {
    if (query.deposit !== DEFAULTS.deposit) {
      url.searchParams.set('deposit', query.deposit);
    }
    if (query.monthlyRent !== DEFAULTS.monthlyRent) {
      url.searchParams.set('monthlyRent', query.monthlyRent);
    }
  } else if (
    query.dealType !== DEFAULTS.dealType ||
    query.amount !== DEFAULTS.amount
  ) {
    url.searchParams.set('amount', query.amount);
  }

  if (query.taxType !== DEFAULTS.taxType) {
    url.searchParams.set('taxType', query.taxType);
  }

  url.searchParams.set('share', '1');

  return isRelative
    ? `${url.pathname}${url.search}${url.hash}`
    : url.toString();
}
