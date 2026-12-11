import { createParser, parseAsStringLiteral } from 'nuqs';
import {
  PRICE_BASES,
  PRICE_MODES,
  PYEONG_PRICE_QUERY_KEYS,
  sanitizeWonText,
} from '../public.ts';

const wonTextParser = createParser({
  parse: (value: string) => sanitizeWonText(value) || null,
  serialize: (value: string) => value,
}).withDefault('');

/** 평단가 영역의 URL 상태. 값이 없는 기존 공유 링크는 빈 금액으로 열린다. */
export const PYEONG_PRICE_QUERY_PARSERS = {
  [PYEONG_PRICE_QUERY_KEYS.priceMode]:
    parseAsStringLiteral(PRICE_MODES).withDefault('unit'),
  [PYEONG_PRICE_QUERY_KEYS.price]: wonTextParser,
  [PYEONG_PRICE_QUERY_KEYS.pyeongPrice]: wonTextParser,
  [PYEONG_PRICE_QUERY_KEYS.basis]:
    parseAsStringLiteral(PRICE_BASES).withDefault('supply'),
} as const;
