import type {
  ComplexCodeQuery,
  PublicComplexFacilities,
  PublicComplexProfile,
  PublicDataResult,
} from '../../../domain/contract.ts';
import {
  cleanNumber,
  cleanText,
  fetchDataGoKrBody,
  type DataGoKrClientOptions,
} from './common.ts';

export const D2_PROFILE_ENDPOINT =
  'https://apis.data.go.kr/1613000/AptBasisInfoServiceV6/getAphusBassInfoV6';
export const D2_FACILITIES_ENDPOINT =
  'https://apis.data.go.kr/1613000/AptBasisInfoServiceV6/getAphusDtlInfoV6';

interface RawD2ProfileBody {
  item?: Record<string, unknown>;
}

interface RawD2DetailBody {
  item?: Record<string, unknown>;
}

function normalizeApprovalDate(raw: unknown): {
  approvalDate: string | null;
  approvalYear: number | null;
} {
  const digits = cleanText(raw)?.replaceAll(/[^0-9]/g, '');
  if (!digits || digits.length < 4) {
    return { approvalDate: null, approvalYear: null };
  }

  const year = Number(digits.slice(0, 4));
  const approvalYear = Number.isInteger(year) && year > 1900 ? year : null;

  if (digits.length === 8) {
    return {
      approvalDate: `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}`,
      approvalYear,
    };
  }

  return { approvalDate: null, approvalYear };
}

export async function getComplexProfile(
  query: ComplexCodeQuery,
  options: DataGoKrClientOptions = {}
): Promise<PublicDataResult<PublicComplexProfile>> {
  const response = await fetchDataGoKrBody<RawD2ProfileBody>(
    D2_PROFILE_ENDPOINT,
    { kaptCode: query.kaptCode },
    options
  );

  if (!response.ok) {
    return {
      ok: false,
      reason: response.reason,
      ...(response.statusCode !== undefined
        ? { statusCode: response.statusCode }
        : {}),
      requestCount: response.requestCount,
    };
  }

  const item = response.body.item;
  const kaptCode = cleanText(item?.kaptCode);
  const kaptName = cleanText(item?.kaptName);

  if (!item || !kaptCode || !kaptName) {
    return {
      ok: false,
      reason: 'invalid-response',
      requestCount: response.requestCount,
    };
  }

  const { approvalDate, approvalYear } = normalizeApprovalDate(
    item.kaptUsedate
  );

  return {
    ok: true,
    data: {
      kaptCode,
      kaptName,
      bjdCode: cleanText(item.bjdCode),
      jibunAddress: cleanText(item.kaptAddr),
      roadAddress: cleanText(item.doroJuso),
      approvalDate,
      approvalYear,
      buildingsCount: cleanNumber(item.kaptDongCnt),
      households: cleanNumber(item.kaptdaCnt),
      heatingType: cleanText(item.codeHeatNm),
      saleType: cleanText(item.codeSaleNm),
      hallType: cleanText(item.codeHallNm),
      areaBuckets: {
        upTo60: cleanNumber(item.kaptMparea60),
        upTo85: cleanNumber(item.kaptMparea85),
        upTo135: cleanNumber(item.kaptMparea135),
        over135: cleanNumber(item.kaptMparea136),
      },
    },
    fetchedAt: new Date().toISOString(),
    requestCount: response.requestCount,
  };
}

export async function getComplexFacilities(
  query: ComplexCodeQuery,
  options: DataGoKrClientOptions = {}
): Promise<PublicDataResult<PublicComplexFacilities>> {
  const response = await fetchDataGoKrBody<RawD2DetailBody>(
    D2_FACILITIES_ENDPOINT,
    { kaptCode: query.kaptCode },
    options
  );

  if (!response.ok) {
    return {
      ok: false,
      reason: response.reason,
      ...(response.statusCode !== undefined
        ? { statusCode: response.statusCode }
        : {}),
      requestCount: response.requestCount,
    };
  }

  const item = response.body.item;
  const kaptCode = cleanText(item?.kaptCode);

  if (!item || !kaptCode) {
    return {
      ok: false,
      reason: 'invalid-response',
      requestCount: response.requestCount,
    };
  }

  return {
    ok: true,
    data: {
      kaptCode,
      parkingGround: cleanNumber(item.kaptdPcnt),
      parkingUnderground: cleanNumber(item.kaptdPcntu),
      busWalkTime: cleanText(item.kaptdWtimebus),
      subwayLine: cleanText(item.subwayLine),
      subwayStation: cleanText(item.subwayStation),
      subwayWalkTime: cleanText(item.kaptdWtimesub),
      convenientFacility: cleanText(item.convenientFacility),
      educationFacility: cleanText(item.educationFacility),
      welfareFacility: cleanText(item.welfareFacility),
    },
    fetchedAt: new Date().toISOString(),
    requestCount: response.requestCount,
  };
}
