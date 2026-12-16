import type {
  ApartmentAreaBand,
  ApartmentAreaFilter,
  ApartmentQuickAreaBand,
  ApartmentQuickBandLatestSummary,
  ApartmentSaleRecord,
} from './contract.ts';

export interface ApartmentAreaGroup {
  groupKey: string;
  label: string;
  band: ApartmentAreaBand;
  minAreaM2: number;
  maxAreaM2: number;
  areasM2: number[];
  records: ApartmentSaleRecord[];
  latestContractDate: string;
  latestDaySales: ApartmentSaleRecord[];
}

const AREA_TOLERANCE = 1e-9;

export function getExclusiveAreaBand(areaM2: number): ApartmentAreaBand {
  if (areaM2 <= 60) return 'le60';
  if (areaM2 <= 85) return 'gt60-le85';
  return 'gt85';
}

export function compareSalesDeterministic(
  left: ApartmentSaleRecord,
  right: ApartmentSaleRecord
): number {
  return (
    right.contractDate.localeCompare(left.contractDate) ||
    right.priceWon - left.priceWon ||
    left.id.localeCompare(right.id)
  );
}

export function matchesAreaFilter(
  areaM2: number,
  areaFilter: ApartmentAreaFilter
): boolean {
  switch (areaFilter) {
    case 'all':
      return true;
    case 'le60':
      return areaM2 <= 60;
    case 'gt60-le85':
      return areaM2 > 60 && areaM2 <= 85;
    case 'gt85':
      return areaM2 > 85;
    case 'band-59':
      return areaM2 >= 59 && areaM2 < 60;
    case 'band-84':
      return areaM2 >= 84 && areaM2 < 85;
  }
}

function formatCompactAreaNumber(areaM2: number): string {
  return Number.isInteger(areaM2)
    ? String(areaM2)
    : String(Number(areaM2.toFixed(2)));
}

/**
 * 평형 묶음 표시 라벨을 생성한다.
 * 같은 정수 대역에 속하면 `84㎡대`, 정수 대역을 걸치면 `84.99~85㎡`처럼 표시한다.
 */
export function formatAreaGroupLabel(
  minAreaM2: number,
  maxAreaM2: number
): string {
  const minFloor = Math.floor(minAreaM2);
  const maxFloor = Math.floor(maxAreaM2);
  if (minFloor === maxFloor) {
    return `${minFloor}㎡대`;
  }
  return `${formatCompactAreaNumber(minAreaM2)}~${formatCompactAreaNumber(maxAreaM2)}㎡`;
}

/**
 * 해제 거래를 제거하고 60·85㎡ 세율 경계를 먼저 분리한 뒤,
 * 각 구간에서 현재 묶음 최솟값과의 차이가 1㎡ 이하인 전용면적을 한 묶음으로 묶는다.
 */
export function buildApartmentAreaGroups(
  records: readonly ApartmentSaleRecord[]
): ApartmentAreaGroup[] {
  const activeRecords = records.filter(record => record.status !== 'cancelled');
  if (activeRecords.length === 0) {
    return [];
  }

  const areas = [...new Set(activeRecords.map(r => r.exclusiveAreaM2))].sort(
    (a, b) => a - b
  );

  const buckets: Array<{
    band: ApartmentAreaBand;
    minAreaM2: number;
    maxAreaM2: number;
    areasM2: number[];
  }> = [];

  for (const band of ['le60', 'gt60-le85', 'gt85'] as const) {
    const bandAreas = areas.filter(area => getExclusiveAreaBand(area) === band);
    let current: (typeof buckets)[number] | null = null;

    for (const area of bandAreas) {
      if (!current || area - current.minAreaM2 > 1 + AREA_TOLERANCE) {
        current = {
          band,
          minAreaM2: area,
          maxAreaM2: area,
          areasM2: [area],
        };
        buckets.push(current);
      } else {
        current.maxAreaM2 = area;
        current.areasM2.push(area);
      }
    }
  }

  return buckets.map(bucket => {
    const areaSet = new Set(bucket.areasM2);
    const groupRecords = activeRecords
      .filter(record => areaSet.has(record.exclusiveAreaM2))
      .sort(compareSalesDeterministic);
    const latestContractDate = groupRecords[0]?.contractDate ?? '';
    const latestDaySales = latestContractDate
      ? groupRecords.filter(
          record => record.contractDate === latestContractDate
        )
      : [];

    return {
      groupKey: `${bucket.band}:${formatCompactAreaNumber(bucket.minAreaM2)}`,
      label: formatAreaGroupLabel(bucket.minAreaM2, bucket.maxAreaM2),
      band: bucket.band,
      minAreaM2: bucket.minAreaM2,
      maxAreaM2: bucket.maxAreaM2,
      areasM2: bucket.areasM2,
      records: groupRecords,
      latestContractDate,
      latestDaySales,
    };
  });
}

/**
 * 59㎡대(59 이상 60 미만)·84㎡대(84 이상 85 미만) 빠른 선택이
 * 묶음의 일부에만 해당할 때를 위해 별도 최신일 거래를 보존한다.
 */
export function buildQuickBandSummaries(
  records: readonly ApartmentSaleRecord[]
): ApartmentQuickBandLatestSummary[] {
  const activeRecords = records.filter(record => record.status !== 'cancelled');
  const summaries: ApartmentQuickBandLatestSummary[] = [];

  for (const bandKey of [
    'band-59',
    'band-84',
  ] as const satisfies readonly ApartmentQuickAreaBand[]) {
    const matched = activeRecords
      .filter(record => matchesAreaFilter(record.exclusiveAreaM2, bandKey))
      .sort(compareSalesDeterministic);

    if (matched.length === 0) continue;

    const latestContractDate = matched[0].contractDate;
    summaries.push({
      bandKey,
      latestContractDate,
      latestDaySales: matched.filter(
        record => record.contractDate === latestContractDate
      ),
    });
  }

  return summaries;
}
