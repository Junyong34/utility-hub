import type {
  ApartmentSalesQuery,
  PublicApartmentSaleItem,
  PublicDataResult,
} from '../../../domain/contract.ts';
import {
  cleanNumber,
  cleanText,
  fetchDataGoKrBody,
  type DataGoKrClientOptions,
} from './common.ts';

export const D3_APT_TRADE_DEV_ENDPOINT =
  'https://apis.data.go.kr/1613000/RTMSDataSvcAptTradeDev/getRTMSDataSvcAptTradeDev';

interface RawD3Item {
  aptSeq?: unknown;
  sggCd?: unknown;
  umdCd?: unknown;
  umdNm?: unknown;
  aptNm?: unknown;
  jibun?: unknown;
  bonbun?: unknown;
  bubun?: unknown;
  roadNm?: unknown;
  roadNmBonbun?: unknown;
  roadNmBubun?: unknown;
  buildYear?: unknown;
  dealYear?: unknown;
  dealMonth?: unknown;
  dealDay?: unknown;
  excluUseAr?: unknown;
  floor?: unknown;
  dealAmount?: unknown;
  cdealType?: unknown;
  cdealDay?: unknown;
  dealingGbn?: unknown;
  aptDong?: unknown;
  rgstDate?: unknown;
  landLeaseholdGbn?: unknown;
}

interface RawD3Body {
  totalCount?: unknown;
  items?: RawD3Item[] | string | null | { item?: RawD3Item[] | RawD3Item };
}

function cleanTextOrNumber(value: unknown): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  return cleanText(value);
}

function cleanPadDigits(value: unknown, length: number): string | null {
  const raw = cleanTextOrNumber(value);
  if (!raw) {
    return null;
  }
  const digits = raw.replace(/\D/g, '');
  if (!digits) {
    return null;
  }
  return digits.padStart(length, '0');
}

function stripLeadingZeros(digits: string | null): string | null {
  if (!digits) {
    return null;
  }
  const num = Number.parseInt(digits, 10);
  if (!Number.isFinite(num) || num <= 0) {
    return null;
  }
  return String(num);
}

function buildRoadBuildingNumber(
  bonbunRaw: unknown,
  bubunRaw: unknown
): string | null {
  const main = stripLeadingZeros(cleanPadDigits(bonbunRaw, 5));
  if (!main) {
    return null;
  }
  const sub = stripLeadingZeros(cleanPadDigits(bubunRaw, 5));
  return sub ? `${main}-${sub}` : main;
}

function normalizeRegistrationDate(value: unknown): string | null {
  const text = cleanText(value);
  if (!text) {
    return null;
  }
  const shortMatch = text.match(/^(\d{2})\.(\d{2})\.(\d{2})$/);
  if (shortMatch) {
    return `20${shortMatch[1]}-${shortMatch[2]}-${shortMatch[3]}`;
  }
  const fullMatch = text.match(/^(\d{4})[.\-/](\d{2})[.\-/](\d{2})$/);
  if (fullMatch) {
    return `${fullMatch[1]}-${fullMatch[2]}-${fullMatch[3]}`;
  }
  const compactMatch = text.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (compactMatch) {
    return `${compactMatch[1]}-${compactMatch[2]}-${compactMatch[3]}`;
  }
  return text;
}

function parseLandLeasehold(value: unknown): boolean | null {
  const text = cleanText(value)?.toUpperCase();
  if (text === 'Y') {
    return true;
  }
  if (text === 'N') {
    return false;
  }
  return null;
}

function parseDealAmountWon(value: unknown): number | null {
  const text = cleanTextOrNumber(value);
  if (!text) {
    return null;
  }
  const numericText = text.replace(/,/g, '').replace(/\s+/g, '');
  if (!/^\d+(?:\.\d+)?$/.test(numericText)) {
    return null;
  }
  const amountManWon = Number(numericText);
  if (!Number.isFinite(amountManWon) || amountManWon <= 0) {
    return null;
  }
  return Math.round(amountManWon * 10_000);
}

function extractItems(body: RawD3Body): RawD3Item[] {
  if (!body.items || typeof body.items === 'string') {
    return [];
  }
  if (Array.isArray(body.items)) {
    return body.items;
  }
  const nested = body.items.item;
  if (Array.isArray(nested)) {
    return nested;
  }
  return nested ? [nested] : [];
}

function mapRawItem(
  raw: RawD3Item,
  expectedDistrictCode: string,
  expectedContractMonth: string
): Omit<PublicApartmentSaleItem, 'sourceRecordKey'> | null {
  const districtCode = cleanPadDigits(raw.sggCd, 5);
  const legalDongName = cleanText(raw.umdNm);
  const aptName = cleanText(raw.aptNm);
  const dealYear = cleanNumber(raw.dealYear);
  const dealMonth = cleanNumber(raw.dealMonth);
  const dealDay = cleanNumber(raw.dealDay);
  const areaRaw = cleanNumber(raw.excluUseAr);
  const floorRaw = cleanNumber(raw.floor);
  const priceWon = parseDealAmountWon(raw.dealAmount);

  if (
    !districtCode ||
    districtCode !== expectedDistrictCode ||
    !legalDongName ||
    !aptName ||
    dealYear === null ||
    dealMonth === null ||
    dealDay === null ||
    areaRaw === null ||
    areaRaw <= 0 ||
    floorRaw === null ||
    priceWon === null
  ) {
    return null;
  }

  const ym = `${String(Math.trunc(dealYear)).padStart(4, '0')}${String(
    Math.trunc(dealMonth)
  ).padStart(2, '0')}`;
  if (ym !== expectedContractMonth) {
    return null;
  }

  const dayInt = Math.trunc(dealDay);
  if (dayInt < 1 || dayInt > 31) {
    return null;
  }

  const contractDate = `${ym.slice(0, 4)}-${ym.slice(4, 6)}-${String(
    dayInt
  ).padStart(2, '0')}`;

  const cancelType = cleanText(raw.cdealType);
  const cancelDate = cleanText(raw.cdealDay);
  const isCancelled = cancelType !== null || cancelDate !== null;

  const buildYearRaw = cleanNumber(raw.buildYear);
  const buildYear =
    buildYearRaw !== null && buildYearRaw >= 1900 && buildYearRaw <= 2100
      ? Math.trunc(buildYearRaw)
      : null;

  return {
    aptSeq: cleanText(raw.aptSeq),
    districtCode,
    legalDongCode: cleanPadDigits(raw.umdCd, 5),
    legalDongName,
    aptName,
    jibun: cleanTextOrNumber(raw.jibun),
    bonbun: cleanPadDigits(raw.bonbun, 4),
    bubun: cleanPadDigits(raw.bubun, 4),
    roadName: cleanText(raw.roadNm),
    roadBuildingNumber: buildRoadBuildingNumber(
      raw.roadNmBonbun,
      raw.roadNmBubun
    ),
    buildYear,
    contractDate,
    exclusiveAreaM2: Math.round(areaRaw * 100) / 100,
    floor: Math.trunc(floorRaw),
    priceWon,
    status: isCancelled ? 'cancelled' : 'active',
    cancelDate,
    dealingType: cleanText(raw.dealingGbn),
    aptDong: cleanText(raw.aptDong),
    registrationDate: normalizeRegistrationDate(raw.rgstDate),
    landLeasehold: parseLandLeasehold(raw.landLeaseholdGbn),
  };
}

export async function listApartmentSales(
  query: ApartmentSalesQuery,
  options: DataGoKrClientOptions = {}
): Promise<PublicDataResult<PublicApartmentSaleItem[]>> {
  if (
    !/^\d{5}$/.test(query.districtCode) ||
    !/^\d{6}$/.test(query.contractMonth)
  ) {
    return {
      ok: false,
      reason: 'invalid-response',
      requestCount: 0,
    };
  }

  const numOfRows = Math.min(1000, Math.max(1, query.numOfRows ?? 1000));
  const rows: PublicApartmentSaleItem[] = [];
  const signatureCounts = new Map<string, number>();
  let totalRequestCount = 0;
  let pageNo = 1;
  let expectedTotalCount = 0;

  while (true) {
    const response = await fetchDataGoKrBody<RawD3Body>(
      D3_APT_TRADE_DEV_ENDPOINT,
      {
        LAWD_CD: query.districtCode,
        DEAL_YMD: query.contractMonth,
        pageNo,
        numOfRows,
        _type: 'json',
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
      const mapped = mapRawItem(raw, query.districtCode, query.contractMonth);
      if (!mapped) {
        return {
          ok: false,
          reason: 'invalid-response',
          requestCount: totalRequestCount,
        };
      }

      const baseSignature = [
        mapped.districtCode,
        mapped.legalDongName,
        mapped.aptSeq ?? mapped.aptName,
        mapped.contractDate,
        mapped.exclusiveAreaM2,
        mapped.floor,
        mapped.priceWon,
        mapped.status,
      ].join('|');
      const seq = (signatureCounts.get(baseSignature) ?? 0) + 1;
      signatureCounts.set(baseSignature, seq);

      rows.push({
        sourceRecordKey: `${baseSignature}#${seq}`,
        ...mapped,
      });
    }

    const totalPages = Math.ceil(expectedTotalCount / numOfRows);
    if (pageNo >= totalPages) {
      break;
    }

    pageNo += 1;
  }

  if (rows.length < expectedTotalCount) {
    return {
      ok: false,
      reason: 'invalid-response',
      requestCount: totalRequestCount,
    };
  }

  return {
    ok: true,
    data: rows,
    fetchedAt: new Date().toISOString(),
    requestCount: totalRequestCount,
  };
}
