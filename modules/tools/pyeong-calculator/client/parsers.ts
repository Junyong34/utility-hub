import { createParser, parseAsStringLiteral } from 'nuqs';
import {
  AREA_UNITS,
  DEFAULT_EXCLUSIVE_AREA,
  PYEONG_QUERY_KEYS,
  sanitizeAreaText,
} from '../public.ts';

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
