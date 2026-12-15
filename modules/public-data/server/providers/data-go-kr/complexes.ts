import type {
  ComplexListQuery,
  PublicComplexListItem,
  PublicDataResult,
} from '../../../domain/contract.ts';
import {
  cleanText,
  fetchDataGoKrBody,
  type DataGoKrClientOptions,
} from './common.ts';

export const D1_LIST_ENDPOINT =
  'https://apis.data.go.kr/1613000/AptListService4/getSigunguAptList4';

interface RawD1Item {
  kaptCode?: unknown;
  kaptName?: unknown;
  bjdCode?: unknown;
  as1?: unknown;
  as2?: unknown;
  as3?: unknown;
  as4?: unknown;
}

interface RawD1Body {
  totalCount?: unknown;
  items?: RawD1Item[] | { item?: RawD1Item[] | RawD1Item };
}

function extractItems(body: RawD1Body): RawD1Item[] {
  if (Array.isArray(body.items)) {
    return body.items;
  }
  const nested = body.items?.item;
  if (Array.isArray(nested)) {
    return nested;
  }
  return nested ? [nested] : [];
}

function mapRawItem(raw: RawD1Item): PublicComplexListItem | null {
  const kaptCode = cleanText(raw.kaptCode);
  const kaptName = cleanText(raw.kaptName);
  const bjdCode = cleanText(raw.bjdCode);
  const sidoName = cleanText(raw.as1);
  const sigunguName = cleanText(raw.as2);
  const legalDongName = cleanText(raw.as3);

  if (
    !kaptCode ||
    !kaptName ||
    !bjdCode ||
    !sidoName ||
    !sigunguName ||
    !legalDongName
  ) {
    return null;
  }

  return {
    kaptCode,
    kaptName,
    bjdCode,
    sidoName,
    sigunguName,
    legalDongName,
    riName: cleanText(raw.as4),
  };
}

export async function listComplexes(
  query: ComplexListQuery,
  options: DataGoKrClientOptions = {}
): Promise<PublicDataResult<PublicComplexListItem[]>> {
  const numOfRows = Math.min(300, Math.max(1, query.numOfRows ?? 100));
  const byCode = new Map<string, PublicComplexListItem>();
  let totalRequestCount = 0;
  let pageNo = 1;
  let expectedTotalCount: number | null = null;

  while (true) {
    const response = await fetchDataGoKrBody<RawD1Body>(
      D1_LIST_ENDPOINT,
      {
        sigunguCode: query.sigunguCode,
        pageNo,
        numOfRows,
      },
      options
    );
    totalRequestCount += response.requestCount;

    if (!response.ok) {
      return {
        ok: false,
        reason: response.reason,
        ...(response.statusCode !== undefined
          ? { statusCode: response.statusCode }
          : {}),
        requestCount: totalRequestCount,
      };
    }

    const totalCountRaw = Number(response.body.totalCount ?? 0);
    if (!Number.isFinite(totalCountRaw) || totalCountRaw < 0) {
      return {
        ok: false,
        reason: 'invalid-response',
        requestCount: totalRequestCount,
      };
    }

    expectedTotalCount = totalCountRaw;
    if (expectedTotalCount === 0) {
      return {
        ok: true,
        data: [],
        fetchedAt: new Date().toISOString(),
        requestCount: totalRequestCount,
      };
    }

    const rawItems = extractItems(response.body);
    if (rawItems.length === 0) {
      return {
        ok: false,
        reason: 'invalid-response',
        requestCount: totalRequestCount,
      };
    }

    for (const raw of rawItems) {
      const mapped = mapRawItem(raw);
      if (!mapped) {
        return {
          ok: false,
          reason: 'invalid-response',
          requestCount: totalRequestCount,
        };
      }
      if (!byCode.has(mapped.kaptCode)) {
        byCode.set(mapped.kaptCode, mapped);
      }
    }

    const totalPages = Math.ceil(expectedTotalCount / numOfRows);
    if (pageNo >= totalPages) {
      break;
    }

    pageNo += 1;
  }

  return {
    ok: true,
    data: [...byCode.values()],
    fetchedAt: new Date().toISOString(),
    requestCount: totalRequestCount,
  };
}
