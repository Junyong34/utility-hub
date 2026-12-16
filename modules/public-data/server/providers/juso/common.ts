import {
  readPublicDataEnv,
  type PublicDataEnv,
} from '../../../../../config/env/public-data.server.ts';
import type { PublicDataResult } from '../../../domain/contract.ts';
import { requestPublicText, type HttpFetchOptions } from '../../http.ts';

export type JusoOptions = HttpFetchOptions &
  Pick<PublicDataEnv, 'jusoSearchKey' | 'jusoCoordKey'>;

export async function requestJuso<T>(
  operation: 'addrLinkApi' | 'addrCoordApi',
  params: Record<string, string>,
  parse: (row: Record<string, unknown>) => T,
  options: JusoOptions
): Promise<PublicDataResult<T[]>> {
  const env = options.fetchImpl ? options : readPublicDataEnv();
  const key =
    operation === 'addrLinkApi'
      ? (options.jusoSearchKey ?? env.jusoSearchKey)
      : (options.jusoCoordKey ?? env.jusoCoordKey);
  if (!key) return { ok: false, reason: 'missing-config', requestCount: 0 };
  // Restore only omitted Base64 padding. Never reinterpret opaque keys.
  const canonical = Buffer.from(key, 'base64').toString('base64');
  const url = new URL(
    'https://business.juso.go.kr/addrlink/' + operation + '.do'
  );
  url.search = new URLSearchParams({
    ...params,
    confmKey: canonical.startsWith(key) ? canonical : key,
    resultType: 'json',
    currentPage: '1',
    countPerPage: '100',
  }).toString();
  const result = await requestPublicText(url, options);
  const { requestCount } = result;
  if (!result.ok) return { ok: false, reason: result.reason, requestCount };
  try {
    const { common, juso } = JSON.parse(result.text).results;
    const code = String(common.errorCode);
    if (code !== '0')
      return {
        ok: false,
        reason:
          code === 'E0001' ? 'auth' : code === 'E0007' ? 'quota' : 'upstream',
        requestCount,
      };
    const rows = juso ?? [];
    if (
      !Array.isArray(rows) ||
      String(rows.length) !== String(common.totalCount)
    )
      throw new Error();
    return {
      ok: true,
      data: rows.map(parse),
      requestCount,
      fetchedAt: new Date().toISOString(),
    };
  } catch {
    return { ok: false, reason: 'invalid-response', requestCount };
  }
}
export function field(value: unknown, pattern: RegExp = /\S/) {
  if (typeof value !== 'string' || !pattern.test(value.trim()))
    throw new Error('Invalid address field');
  return value.trim();
}
