import { createParser, parseAsStringLiteral } from 'nuqs';
import {
  BROKERAGE_DEAL_TYPES,
  BROKERAGE_TAX_TYPES,
  DEFAULT_BROKERAGE_FEE_QUERY as DEFAULTS,
  isAmountText,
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
