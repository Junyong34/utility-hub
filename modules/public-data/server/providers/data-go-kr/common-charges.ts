import type {
  ManagementFeeQuery,
  PublicCommonChargeItem,
  PublicCommonCharges,
  PublicDataErrorReason,
  PublicDataResult,
} from '../../../domain/contract.ts';
import {
  cleanNumber,
  fetchDataGoKrBody,
  type DataGoKrClientOptions,
} from './common.ts';

const D4_BASE_ENDPOINT =
  'https://apis.data.go.kr/1613000/AptCmnuseManageCostServiceV3';

const COMMON_COST_OPERATIONS = [
  {
    itemKey: 'labor',
    operation: 'getHsmpLaborCostInfoV3',
    label: '인건비',
    fields: [
      'pay',
      'sundryCost',
      'bonus',
      'pension',
      'accidentPremium',
      'employPremium',
      'nationalPension',
      'healthPremium',
      'welfareBenefit',
    ],
  },
  {
    itemKey: 'office',
    operation: 'getHsmpOfcrkCostInfoV3',
    label: '제사무비',
    fields: ['officeSupply', 'bookSupply', 'transportCost'],
  },
  {
    itemKey: 'tax',
    operation: 'getHsmpTaxdueInfoV3',
    label: '제세공과금',
    fields: ['electCost', 'telCost', 'postageCost', 'taxrestCost'],
  },
  {
    itemKey: 'cleaning',
    operation: 'getHsmpCleaningCostInfoV3',
    label: '청소비',
    fields: ['cleanCost'],
  },
  {
    itemKey: 'guard',
    operation: 'getHsmpGuardCostInfoV3',
    label: '경비비',
    fields: ['guardCost'],
  },
  {
    itemKey: 'disinfection',
    operation: 'getHsmpDisinfectionCostInfoV3',
    label: '소독비',
    fields: ['disinfCost'],
  },
  {
    itemKey: 'elevator',
    operation: 'getHsmpElevatorMntncCostInfoV3',
    label: '승강기유지비',
    fields: ['elevCost'],
  },
  {
    itemKey: 'repairs',
    operation: 'getHsmpRepairsCostInfoV3',
    label: '수선비',
    fields: ['lrefCost1'],
  },
  {
    itemKey: 'facility',
    operation: 'getHsmpFacilityMntncCostInfoV3',
    label: '시설유지비',
    fields: ['lrefCost2'],
  },
  {
    itemKey: 'consign',
    operation: 'getHsmpConsignManageFeeInfoV3',
    label: '위탁관리수수료',
    fields: ['manageCost'],
  },
] as const;

interface RawItemBody {
  item?: Record<string, unknown> | Record<string, unknown>[];
}

function sumDefinedNumericFields(
  item: Record<string, unknown>,
  fields: readonly string[]
): number | null {
  let hasAny = false;
  let sum = 0;

  for (const field of fields) {
    const val = cleanNumber(item[field]);
    if (val !== null && val >= 0) {
      sum += Math.round(val);
      hasAny = true;
    }
  }

  return hasAny ? sum : null;
}

export async function getCommonCharges(
  query: ManagementFeeQuery,
  options: DataGoKrClientOptions = {}
): Promise<PublicDataResult<PublicCommonCharges>> {
  if (!query.kaptCode.trim() || !/^\d{6}$/.test(query.billingMonth)) {
    return {
      ok: false,
      reason: 'invalid-response',
      requestCount: 0,
    };
  }

  const items: PublicCommonChargeItem[] = [];
  const missingItemLabels: string[] = [];
  let totalRequestCount = 0;
  let lastErrorReason: PublicDataErrorReason = 'upstream';
  let lastStatusCode: number | undefined;

  for (const spec of COMMON_COST_OPERATIONS) {
    const response = await fetchDataGoKrBody<RawItemBody>(
      `${D4_BASE_ENDPOINT}/${spec.operation}`,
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

    const amountWon = sumDefinedNumericFields(rawItem, spec.fields);
    if (amountWon === null) {
      missingItemLabels.push(spec.label);
      continue;
    }

    items.push({
      itemKey: spec.itemKey,
      label: spec.label,
      amountWon,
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

  const totalWon = items.reduce((sum, item) => sum + item.amountWon, 0);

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
