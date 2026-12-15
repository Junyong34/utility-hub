import type {
  ManagementFeeQuery,
  PublicDataResult,
  PublicRepairReserveCharge,
} from '../../../domain/contract.ts';
import {
  cleanNumber,
  fetchDataGoKrBody,
  type DataGoKrClientOptions,
} from './common.ts';

export const D6_MONTH_FEE_ENDPOINT =
  'https://apis.data.go.kr/1613000/AptRepairsCostServiceV3/getHsmpMonthFeeInfoV3';

interface RawRepairReserveBody {
  item?: { sLevy?: unknown } | Array<{ sLevy?: unknown }>;
}

export async function getRepairReserveCharge(
  query: ManagementFeeQuery,
  options: DataGoKrClientOptions = {}
): Promise<PublicDataResult<PublicRepairReserveCharge>> {
  if (!query.kaptCode.trim() || !/^\d{6}$/.test(query.billingMonth)) {
    return {
      ok: false,
      reason: 'invalid-response',
      requestCount: 0,
    };
  }

  const response = await fetchDataGoKrBody<RawRepairReserveBody>(
    D6_MONTH_FEE_ENDPOINT,
    {
      kaptCode: query.kaptCode,
      searchDate: query.billingMonth,
    },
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

  const rawItem = Array.isArray(response.body.item)
    ? response.body.item[0]
    : response.body.item;
  const levy = rawItem ? cleanNumber(rawItem.sLevy) : null;

  if (levy === null || levy < 0) {
    return {
      ok: false,
      reason: 'invalid-response',
      requestCount: response.requestCount,
    };
  }

  return {
    ok: true,
    data: {
      kaptCode: query.kaptCode,
      billingMonth: query.billingMonth,
      monthlyLevyWon: Math.round(levy),
    },
    fetchedAt: new Date().toISOString(),
    requestCount: response.requestCount,
  };
}
