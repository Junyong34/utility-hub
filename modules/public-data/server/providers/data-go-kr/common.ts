import { readPublicDataEnv } from '../../../../../config/env/public-data.server.ts';
import type { PublicDataErrorReason } from '../../../domain/contract.ts';
import { requestPublicText, type FetchLike } from '../../http.ts';

export interface DataGoKrClientOptions {
  serviceKey?: string;
  fetchImpl?: FetchLike;
  timeoutMs?: number;
  maxRetries?: number;
  retryDelayMs?: number;
}

export function resolveDataGoKrServiceKey(explicitKey?: string): string | null {
  const trimmed = explicitKey?.trim() || readPublicDataEnv().dataGoKrServiceKey;
  if (!trimmed) {
    return null;
  }

  try {
    return decodeURIComponent(trimmed);
  } catch {
    return trimmed;
  }
}

export function cleanText(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function cleanNumber(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) {
      return null;
    }
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function classifyXmlOrTextError(
  text: string
): PublicDataErrorReason | null {
  if (
    !text.includes('OpenAPI_ServiceResponse') &&
    !text.includes('cmmMsgHeader')
  ) {
    return null;
  }

  if (
    text.includes('SERVICE_ACCESS_DENIED_ERROR') ||
    text.includes('SERVICE_KEY_IS_NOT_REGISTERED_ERROR') ||
    text.includes('NO_OPENAPI_SERVICE_ERROR') ||
    text.includes('INVALID_REQUEST_PARAMETER_ERROR')
  ) {
    return 'auth';
  }

  if (
    text.includes('LIMITED_NUMBER_OF_SERVICE_REQUESTS_EXCEEDS_ERROR') ||
    text.includes('LIMITED_NUMBER_OF_SERVICE_REQUESTS_PER_SECOND_EXCEEDS_ERROR')
  ) {
    return 'quota';
  }

  return 'upstream';
}

export async function fetchDataGoKrBody<TBody>(
  endpoint: string,
  params: Record<string, string | number>,
  options: DataGoKrClientOptions = {}
): Promise<
  | { ok: true; body: TBody; requestCount: number }
  | {
      ok: false;
      reason: PublicDataErrorReason;
      statusCode?: number;
      requestCount: number;
    }
> {
  const serviceKey = resolveDataGoKrServiceKey(options.serviceKey);
  if (!serviceKey) {
    return { ok: false, reason: 'missing-config', requestCount: 0 };
  }

  const url = new URL(endpoint);
  url.searchParams.set('serviceKey', serviceKey);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }

  const retryDelayMs = options.retryDelayMs ?? (options.fetchImpl ? 0 : 600);
  const maxGatewayRetries = options.maxRetries ?? 3;
  let totalRequestCount = 0;

  for (let attempt = 0; attempt <= maxGatewayRetries; attempt += 1) {
    const httpRes = await requestPublicText(url, {
      fetchImpl: options.fetchImpl,
      timeoutMs: options.timeoutMs,
      maxRetries: options.maxRetries,
      retryDelayMs,
    });
    totalRequestCount += httpRes.requestCount;

    if (!httpRes.ok) {
      const xmlReason = httpRes.text
        ? classifyXmlOrTextError(httpRes.text)
        : null;
      return {
        ok: false,
        reason: xmlReason ?? httpRes.reason,
        ...(httpRes.statusCode !== undefined
          ? { statusCode: httpRes.statusCode }
          : {}),
        requestCount: totalRequestCount,
      };
    }

    const xmlError = classifyXmlOrTextError(httpRes.text);
    if (xmlError) {
      const isTransientGatewayError =
        xmlError === 'upstream' ||
        httpRes.text.includes(
          'LIMITED_NUMBER_OF_SERVICE_REQUESTS_PER_SECOND_EXCEEDS_ERROR'
        );
      if (isTransientGatewayError && attempt < maxGatewayRetries) {
        if (retryDelayMs > 0) {
          await new Promise(resolve =>
            setTimeout(resolve, retryDelayMs * (attempt + 1))
          );
        }
        continue;
      }

      return {
        ok: false,
        reason: xmlError,
        statusCode: httpRes.status,
        requestCount: totalRequestCount,
      };
    }

    let parsed: {
      response?: {
        header?: { resultCode?: string };
        body?: TBody;
      };
    };

    try {
      parsed = JSON.parse(httpRes.text) as typeof parsed;
    } catch {
      return {
        ok: false,
        reason: 'invalid-response',
        statusCode: httpRes.status,
        requestCount: totalRequestCount,
      };
    }

    const resultCode = parsed?.response?.header?.resultCode;
    if (
      (resultCode !== '00' && resultCode !== '000') ||
      !parsed?.response?.body
    ) {
      return {
        ok: false,
        reason: 'upstream',
        statusCode: httpRes.status,
        requestCount: totalRequestCount,
      };
    }

    return {
      ok: true,
      body: parsed.response.body,
      requestCount: totalRequestCount,
    };
  }

  return {
    ok: false,
    reason: 'upstream',
    requestCount: totalRequestCount,
  };
}
