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
