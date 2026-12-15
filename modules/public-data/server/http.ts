import type { PublicDataErrorReason } from '../domain/contract.ts';

export type FetchLike = (
  input: string | URL | Request,
  init?: RequestInit
) => Promise<Response>;

export interface HttpFetchOptions {
  fetchImpl?: FetchLike;
  timeoutMs?: number;
  maxRetries?: number;
  retryDelayMs?: number;
}

export interface HttpJsonResult {
  ok: true;
  status: number;
  text: string;
  requestCount: number;
}

export interface HttpErrorResult {
  ok: false;
  reason: PublicDataErrorReason;
  statusCode?: number;
  text?: string;
  requestCount: number;
}

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_MAX_RETRIES = 2;
const DEFAULT_RETRY_DELAY_MS = 400;

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function isTransientStatus(status: number): boolean {
  return status >= 500 || status === 429;
}

function classifyHttpStatus(status: number): PublicDataErrorReason {
  if (status === 401 || status === 403) {
    return 'auth';
  }
  if (status === 429) {
    return 'quota';
  }
  return 'upstream';
}

export async function requestPublicText(
  url: URL,
  options: HttpFetchOptions = {}
): Promise<HttpJsonResult | HttpErrorResult> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
  const retryDelayMs =
    options.retryDelayMs ?? (options.fetchImpl ? 0 : DEFAULT_RETRY_DELAY_MS);

  let requestCount = 0;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    requestCount += 1;

    try {
      const response = await fetchImpl(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json, text/xml, application/xml;q=0.9',
        },
        signal: AbortSignal.timeout(timeoutMs),
      });

      const text = await response.text();

      if (response.ok) {
        return {
          ok: true,
          status: response.status,
          text,
          requestCount,
        };
      }

      if (isTransientStatus(response.status) && attempt < maxRetries) {
        if (retryDelayMs > 0) {
          await sleep(retryDelayMs * (attempt + 1));
        }
        continue;
      }

      return {
        ok: false,
        reason: classifyHttpStatus(response.status),
        statusCode: response.status,
        text,
        requestCount,
      };
    } catch (error) {
      const isTimeout =
        error instanceof Error &&
        (error.name === 'TimeoutError' || error.name === 'AbortError');

      if (attempt < maxRetries) {
        if (retryDelayMs > 0) {
          await sleep(retryDelayMs * (attempt + 1));
        }
        continue;
      }

      return {
        ok: false,
        reason: isTimeout ? 'timeout' : 'upstream',
        requestCount,
      };
    }
  }

  return {
    ok: false,
    reason: 'upstream',
    requestCount,
  };
}
