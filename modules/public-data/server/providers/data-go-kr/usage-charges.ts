import type {
  ManagementFeeQuery,
  PublicDataErrorReason,
  PublicDataResult,
  PublicUsageChargeItem,
  PublicUsageCharges,
} from '../../../domain/contract.ts';
import {
  cleanNumber,
  fetchDataGoKrBody,
  type DataGoKrClientOptions,
} from './common.ts';

const D5_BASE_ENDPOINT =
  'https://apis.data.go.kr/1613000/AptIndvdlzManageCostServiceV3';

const USAGE_COST_OPERATIONS = [
  {
    itemKey: 'heat',
    operation: 'getHsmpHeatCostInfoV3',
    label: '난방비',
    commonField: 'heatC',
    privateField: 'heatP',
  },
  {
    itemKey: 'hotWater',
    operation: 'getHsmpHotWaterCostInfoV3',
    label: '급탕비',
    commonField: 'waterHotC',
    privateField: 'waterHotP',
  },
  {
    itemKey: 'gas',
    operation: 'getHsmpGasRentalFeeInfoV3',
    label: '가스사용료',
    commonField: 'gasC',
    privateField: 'gasP',
  },
  {
    itemKey: 'electricity',
    operation: 'getHsmpElectricityCostInfoV3',
    label: '전기료',
    commonField: 'electC',
    privateField: 'electP',
  },
  {
    itemKey: 'water',
    operation: 'getHsmpWaterCostInfoV3',
    label: '수도료',
    commonField: 'waterCoolC',
    privateField: 'waterCoolP',
  },
] as const;

interface RawItemBody {
  item?: Record<string, unknown> | Record<string, unknown>[];
}

export async function getUsageCharges(
  query: ManagementFeeQuery,
  options: DataGoKrClientOptions = {}
): Promise<PublicDataResult<PublicUsageCharges>> {
  if (!query.kaptCode.trim() || !/^\d{6}$/.test(query.billingMonth)) {
    return {
      ok: false,
      reason: 'invalid-response',
      requestCount: 0,
    };
  }

  const items: PublicUsageChargeItem[] = [];
  const missingItemLabels: string[] = [];
  let totalRequestCount = 0;
  let lastErrorReason: PublicDataErrorReason = 'upstream';
  let lastStatusCode: number | undefined;

  for (const spec of USAGE_COST_OPERATIONS) {
    const response = await fetchDataGoKrBody<RawItemBody>(
      `${D5_BASE_ENDPOINT}/${spec.operation}`,
      {
        kaptCode: query.kaptCode,
        searchDate: query.billingMonth,
      },
      options
    );
    totalRequestCount += response.requestCount;

    if (!response.ok) {
      if (
        response.reason === 'auth' ||
        response.reason === 'quota' ||
        response.reason === 'missing-config'
      ) {
        return {
          ok: false,
          reason: response.reason,
          ...(response.statusCode !== undefined
            ? { statusCode: response.statusCode }
            : {}),
          requestCount: totalRequestCount,
        };
      }
      lastErrorReason = response.reason;
      lastStatusCode = response.statusCode;
      missingItemLabels.push(spec.label);
      continue;
    }

    const rawItem = Array.isArray(response.body.item)
      ? response.body.item[0]
      : response.body.item;
    if (!rawItem) {
      missingItemLabels.push(spec.label);
      continue;
    }

    const commonVal = cleanNumber(rawItem[spec.commonField]);
    const privateVal = cleanNumber(rawItem[spec.privateField]);
    if (commonVal === null && privateVal === null) {
      missingItemLabels.push(spec.label);
      continue;
    }

    const commonWon = Math.max(0, Math.round(commonVal ?? 0));
    const privateWon = Math.max(0, Math.round(privateVal ?? 0));
    items.push({
      itemKey: spec.itemKey,
      label: spec.label,
      commonWon,
      privateWon,
      totalWon: commonWon + privateWon,
    });
  }

  if (items.length === 0) {
    return {
      ok: false,
      reason: lastErrorReason,
      ...(lastStatusCode !== undefined ? { statusCode: lastStatusCode } : {}),
      requestCount: totalRequestCount,
    };
  }

  const totalWon = items.reduce((sum, item) => sum + item.totalWon, 0);

  return {
    ok: true,
    data: {
      kaptCode: query.kaptCode,
      billingMonth: query.billingMonth,
      items,
      totalWon,
      missingItemLabels,
    },
    fetchedAt: new Date().toISOString(),
    requestCount: totalRequestCount,
  };
}
