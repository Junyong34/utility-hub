import { createParser, parseAsStringLiteral } from 'nuqs';
import {
  CONVERSION_MODES,
  DEFAULT_RENT_CONVERSION_QUERY as DEFAULTS,
  DEPOSIT_CHANGES,
  isAmountText,
  isRateText,
} from '../public.ts';

// 빈 문자열은 사용자가 지운 상태라 그대로 두고, 형식이 깨진 값만 버린다.
const amountParser = createParser({
  parse: (value: string) => (isAmountText(value) ? value : null),
  serialize: (value: string) => value,
});

const rateParser = createParser({
  parse: (value: string) => (isRateText(value) ? value : null),
  serialize: (value: string) => value,
});

export const RENT_CONVERSION_QUERY_PARSERS = {
  mode: parseAsStringLiteral(CONVERSION_MODES).withDefault(DEFAULTS.mode),
  jeonse: amountParser.withDefault(DEFAULTS.jeonse),
  keep: amountParser.withDefault(DEFAULTS.keep),
  deposit: amountParser.withDefault(DEFAULTS.deposit),
  rent: amountParser.withDefault(DEFAULTS.rent),
  change: parseAsStringLiteral(DEPOSIT_CHANGES).withDefault(DEFAULTS.change),
  amount: amountParser.withDefault(DEFAULTS.amount),
  rate: rateParser.withDefault(DEFAULTS.rate),
} as const;

export const RENT_CONVERSION_PARAM_KEYS = [
  'mode',
  'jeonse',
  'keep',
  'deposit',
  'rent',
  'change',
  'amount',
  'rate',
] as const;

export const RENT_CONVERSION_SHARE_QUERY_KEYS = [
  'share',
  ...RENT_CONVERSION_PARAM_KEYS,
] as const;

export function parseRentConversionFromSearchParams(
  searchParams: URLSearchParams
) {
  return {
    mode: RENT_CONVERSION_QUERY_PARSERS.mode.parseServerSide(
      searchParams.get('mode') ?? undefined
    ),
    jeonse: RENT_CONVERSION_QUERY_PARSERS.jeonse.parseServerSide(
      searchParams.get('jeonse') ?? undefined
    ),
    keep: RENT_CONVERSION_QUERY_PARSERS.keep.parseServerSide(
      searchParams.get('keep') ?? undefined
    ),
    deposit: RENT_CONVERSION_QUERY_PARSERS.deposit.parseServerSide(
      searchParams.get('deposit') ?? undefined
    ),
    rent: RENT_CONVERSION_QUERY_PARSERS.rent.parseServerSide(
      searchParams.get('rent') ?? undefined
    ),
    change: RENT_CONVERSION_QUERY_PARSERS.change.parseServerSide(
      searchParams.get('change') ?? undefined
    ),
    amount: RENT_CONVERSION_QUERY_PARSERS.amount.parseServerSide(
      searchParams.get('amount') ?? undefined
    ),
    rate: RENT_CONVERSION_QUERY_PARSERS.rate.parseServerSide(
      searchParams.get('rate') ?? undefined
    ),
  };
}

const RELATIVE_PLACEHOLDER_ORIGIN = 'https://zento.invalid';

export function buildRentConversionShareUrl(
  originAndPath: string,
  state: {
    mode: (typeof CONVERSION_MODES)[number];
    jeonse: string;
    keep: string;
    deposit: string;
    rent: string;
    change: (typeof DEPOSIT_CHANGES)[number];
    amount: string;
    rate: string;
  }
): string {
  const isRootRelative =
    originAndPath.startsWith('/') && !originAndPath.startsWith('//');
  const url = isRootRelative
    ? new URL(originAndPath, RELATIVE_PLACEHOLDER_ORIGIN)
    : new URL(originAndPath);

  url.searchParams.set('share', '1');
  url.searchParams.set(
    'mode',
    RENT_CONVERSION_QUERY_PARSERS.mode.serialize(state.mode)
  );
  url.searchParams.set(
    'jeonse',
    RENT_CONVERSION_QUERY_PARSERS.jeonse.serialize(state.jeonse)
  );
  url.searchParams.set(
    'keep',
    RENT_CONVERSION_QUERY_PARSERS.keep.serialize(state.keep)
  );
  url.searchParams.set(
    'deposit',
    RENT_CONVERSION_QUERY_PARSERS.deposit.serialize(state.deposit)
  );
  url.searchParams.set(
    'rent',
    RENT_CONVERSION_QUERY_PARSERS.rent.serialize(state.rent)
  );
  url.searchParams.set(
    'change',
    RENT_CONVERSION_QUERY_PARSERS.change.serialize(state.change)
  );
  url.searchParams.set(
    'amount',
    RENT_CONVERSION_QUERY_PARSERS.amount.serialize(state.amount)
  );
  url.searchParams.set(
    'rate',
    RENT_CONVERSION_QUERY_PARSERS.rate.serialize(state.rate)
  );

  return isRootRelative
    ? `${url.pathname}${url.search}${url.hash}`
    : url.toString();
}
