import type { PublicApartmentSaleItem } from '../../public-data/public.ts';
import type { ApartmentSaleRecord } from './contract.ts';
import type { CollectedApartmentRecord } from './normalize.ts';

const SALES_SOURCE_LABEL = '국토교통부 아파트 매매 실거래가 상세 자료 (D3)';

export interface AttachSalesToComplexesInput {
  complexes: readonly CollectedApartmentRecord[];
  sales: readonly PublicApartmentSaleItem[];
  asOfDate: string;
  salesCollectionSucceeded: boolean;
}

export interface AttachSalesToComplexesResult {
  complexes: CollectedApartmentRecord[];
  matchedRows: number;
  unmatchedRows: number;
  cancelledRows: number;
  complexesWithSales: number;
  unmatchedSamples: Array<{
    legalDongName: string;
    aptName: string;
    roadAddress: string | null;
    jibun: string | null;
    count: number;
  }>;
}

export function buildRecentContractMonths(
  now: Date = new Date(),
  months = 12
): string[] {
  const kstDate = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const currentYear = kstDate.getUTCFullYear();
  const currentMonth = kstDate.getUTCMonth(); // 0-based
  const result: string[] = [];

  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const d = new Date(Date.UTC(currentYear, currentMonth - offset, 1));
    const yyyy = String(d.getUTCFullYear());
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    result.push(`${yyyy}${mm}`);
  }

  return result;
}

function normalizeToken(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, '');
}

function extractPhaseNumbers(name: string): string[] {
  const matches = [...name.matchAll(/(\d+)\s*차/g)].map(match =>
    String(Number.parseInt(match[1], 10))
  );
  return [...new Set(matches)].sort();
}

function extractComplexNumbers(name: string): {
  hyphenTokens: string[];
  danjiTokens: string[];
} {
  const hyphenTokens = [
    ...new Set(
      [...name.matchAll(/(\d+)-(\d+)/g)].map(
        match =>
          `${Number.parseInt(match[1], 10)}-${Number.parseInt(match[2], 10)}`
      )
    ),
  ].sort();

  const danjiTokens = [
    ...new Set(
      [...name.matchAll(/(\d+(?:-\d+)?)\s*단지/g)].map(match =>
        match[1]
          .split('-')
          .map(part => String(Number.parseInt(part, 10)))
          .join('-')
      )
    ),
  ].sort();

  return { hyphenTokens, danjiTokens };
}

function sameStringArray(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((val, index) => val === b[index]);
}

function hasExplicitQualifierConflict(
  complexName: string,
  saleAptName: string
): boolean {
  const leftPhases = extractPhaseNumbers(complexName);
  const rightPhases = extractPhaseNumbers(saleAptName);
  if (
    leftPhases.length > 0 &&
    rightPhases.length > 0 &&
    !sameStringArray(leftPhases, rightPhases)
  ) {
    return true;
  }

  const leftNum = extractComplexNumbers(complexName);
  const rightNum = extractComplexNumbers(saleAptName);

  if (
    leftNum.hyphenTokens.length > 0 &&
    rightNum.hyphenTokens.length > 0 &&
    !sameStringArray(leftNum.hyphenTokens, rightNum.hyphenTokens)
  ) {
    return true;
  }

  if (leftNum.danjiTokens.length > 0 && rightNum.danjiTokens.length > 0) {
    if (!sameStringArray(leftNum.danjiTokens, rightNum.danjiTokens)) {
      return true;
    }
  }

  if (
    (leftNum.hyphenTokens.length > 0 && rightNum.danjiTokens.length > 0) ||
    (rightNum.hyphenTokens.length > 0 && leftNum.danjiTokens.length > 0)
  ) {
    const leftFlat =
      leftNum.hyphenTokens.length > 0
        ? leftNum.hyphenTokens
        : leftNum.danjiTokens;
    const rightFlat =
      rightNum.hyphenTokens.length > 0
        ? rightNum.hyphenTokens
        : rightNum.danjiTokens;
    if (!sameStringArray(leftFlat, rightFlat)) {
      return true;
    }
  }

  return false;
}

function hasStrictQualifierConflict(
  complexName: string,
  saleAptName: string
): boolean {
  if (hasExplicitQualifierConflict(complexName, saleAptName)) {
    return true;
  }

  const leftPhases = extractPhaseNumbers(complexName);
  const rightPhases = extractPhaseNumbers(saleAptName);
  if (!sameStringArray(leftPhases, rightPhases)) {
    return true;
  }

  const leftNum = extractComplexNumbers(complexName);
  const rightNum = extractComplexNumbers(saleAptName);

  if (!sameStringArray(leftNum.hyphenTokens, rightNum.hyphenTokens)) {
    return true;
  }

  if (leftNum.danjiTokens.length > 0 || rightNum.danjiTokens.length > 0) {
    if (!sameStringArray(leftNum.danjiTokens, rightNum.danjiTokens)) {
      return true;
    }
  }

  return false;
}

function hasBuildYearConflict(
  complex: CollectedApartmentRecord,
  sale: PublicApartmentSaleItem
): boolean {
  if (complex.approvalYear === undefined || sale.buildYear === null) {
    return false;
  }
  return Math.abs(complex.approvalYear - sale.buildYear) > 2;
}

function extractRoadKeys(addressList: readonly string[]): string[] {
  const keys = new Set<string>();
  for (const addr of addressList) {
    const match = addr.match(
      /([가-힣A-Za-z0-9]+(?:대로|로|길))\s+(\d+(?:-\d+)?)/
    );
    if (match) {
      keys.add(`${normalizeToken(match[1])}|${match[2]}`);
    }
  }
  return [...keys];
}

function buildSaleRoadKey(sale: PublicApartmentSaleItem): string | null {
  if (!sale.roadName || !sale.roadBuildingNumber) {
    return null;
  }
  return `${normalizeToken(sale.roadName)}|${sale.roadBuildingNumber}`;
}

function normalizeJibunNumber(raw: string): string | null {
  const cleaned = raw.trim().replace(/-$/, '');
  const match = cleaned.match(/^(\d+)(?:-(\d+))?$/);
  if (!match) {
    return null;
  }
  const main = String(Number.parseInt(match[1], 10));
  const sub = match[2] ? Number.parseInt(match[2], 10) : 0;
  return sub > 0 ? `${main}-${sub}` : main;
}

function extractJibunKeys(
  legalDong: string,
  addressList: readonly string[]
): string[] {
  const keys = new Set<string>();
  const escapedDong = legalDong.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`${escapedDong}\\s+(\\d+(?:-\\d+)?)`);
  for (const addr of addressList) {
    const match = addr.match(pattern);
    if (match) {
      const normalized = normalizeJibunNumber(match[1]);
      if (normalized) {
        keys.add(normalized);
      }
    }
  }
  return [...keys];
}

function buildSaleJibunKey(sale: PublicApartmentSaleItem): string | null {
  if (sale.bonbun) {
    const mainNum = Number.parseInt(sale.bonbun, 10);
    if (Number.isFinite(mainNum) && mainNum > 0) {
      const subNum = sale.bubun ? Number.parseInt(sale.bubun, 10) : 0;
      return subNum > 0 ? `${mainNum}-${subNum}` : String(mainNum);
    }
  }
  if (sale.jibun) {
    return normalizeJibunNumber(sale.jibun);
  }
  return null;
}

function buildNameVariants(rawName: string, legalDong: string): string[] {
  const variants = new Set<string>();
  const candidates = [
    rawName,
    rawName.replace(/\([^)]*\)/g, ' '),
    rawName.replace(/[()]/g, ' '),
  ];

  for (const base of candidates) {
    const trimmed = base.trim();
    const withoutDongPrefix = trimmed.startsWith(legalDong)
      ? trimmed.slice(legalDong.length).trim()
      : trimmed;

    for (const item of [trimmed, withoutDongPrefix]) {
      const compact = normalizeToken(item);
      if (compact) {
        variants.add(compact);
      }
      const withoutSuffix = normalizeToken(
        item.replace(/(?:주상복합|공동주택|아파트)\s*$/g, '')
      );
      if (withoutSuffix) {
        variants.add(withoutSuffix);
      }
    }
  }

  return [...variants];
}

interface IndexedComplex {
  record: CollectedApartmentRecord;
  roadKeys: Set<string>;
  jibunKeys: Set<string>;
  nameVariants: Set<string>;
}

function isAddressCompatibleCandidate(
  complex: CollectedApartmentRecord,
  sale: PublicApartmentSaleItem
): boolean {
  if (hasBuildYearConflict(complex, sale)) {
    return false;
  }
  return !hasExplicitQualifierConflict(complex.name, sale.aptName);
}

function isNameCompatibleCandidate(
  complex: CollectedApartmentRecord,
  sale: PublicApartmentSaleItem
): boolean {
  if (hasBuildYearConflict(complex, sale)) {
    return false;
  }
  return !hasStrictQualifierConflict(complex.name, sale.aptName);
}

function matchSaleToComplex(
  sale: PublicApartmentSaleItem,
  dongCandidates: readonly IndexedComplex[]
): IndexedComplex | null {
  const addressCompatible = dongCandidates.filter(candidate =>
    isAddressCompatibleCandidate(candidate.record, sale)
  );
  if (addressCompatible.length > 0) {
    const saleRoadKey = buildSaleRoadKey(sale);
    if (saleRoadKey) {
      const roadMatches = addressCompatible.filter(candidate =>
        candidate.roadKeys.has(saleRoadKey)
      );
      if (roadMatches.length === 1) {
        return roadMatches[0];
      }
      if (roadMatches.length > 1) {
        return null;
      }
    }

    const saleJibunKey = buildSaleJibunKey(sale);
    if (saleJibunKey) {
      const jibunMatches = addressCompatible.filter(candidate =>
        candidate.jibunKeys.has(saleJibunKey)
      );
      if (jibunMatches.length === 1) {
        return jibunMatches[0];
      }
      if (jibunMatches.length > 1) {
        return null;
      }
    }
  }

  const nameCompatible = dongCandidates.filter(candidate =>
    isNameCompatibleCandidate(candidate.record, sale)
  );
  const saleVariants = buildNameVariants(sale.aptName, sale.legalDongName);
  const nameMatches = nameCompatible.filter(candidate =>
    saleVariants.some(variant => candidate.nameVariants.has(variant))
  );
  if (nameMatches.length === 1) {
    return nameMatches[0];
  }

  return null;
}

export function attachSalesToComplexes({
  complexes,
  sales,
  asOfDate,
  salesCollectionSucceeded,
}: AttachSalesToComplexesInput): AttachSalesToComplexesResult {
  if (!salesCollectionSucceeded) {
    return {
      complexes: complexes.map(complex => ({
        ...complex,
        sales: {
          ...complex.sales,
          status:
            complex.sales.records.length > 0 ? 'delayed' : complex.sales.status,
        },
      })),
      matchedRows: 0,
      unmatchedRows: 0,
      cancelledRows: 0,
      complexesWithSales: complexes.filter(c => c.sales.records.length > 0)
        .length,
      unmatchedSamples: [],
    };
  }

  const byDongKey = new Map<string, IndexedComplex[]>();
  const indexedList: IndexedComplex[] = [];

  for (const record of complexes) {
    const addresses = [
      record.roadAddress,
      record.jibunAddress,
      ...record.previousAddresses,
    ];
    const indexed: IndexedComplex = {
      record,
      roadKeys: new Set(extractRoadKeys(addresses)),
      jibunKeys: new Set(extractJibunKeys(record.legalDong, addresses)),
      nameVariants: new Set(buildNameVariants(record.name, record.legalDong)),
    };
    indexedList.push(indexed);
    const key = `${record.districtCode}|${record.legalDong}`;
    const bucket = byDongKey.get(key) ?? [];
    bucket.push(indexed);
    byDongKey.set(key, bucket);
  }

  const activeByComplexId = new Map<string, ApartmentSaleRecord[]>();
  const cancelledCountByComplexId = new Map<string, number>();
  const unmatchedMap = new Map<
    string,
    {
      legalDongName: string;
      aptName: string;
      roadAddress: string | null;
      jibun: string | null;
      count: number;
    }
  >();

  let matchedRows = 0;
  let unmatchedRows = 0;
  let cancelledRows = 0;

  for (const sale of sales) {
    const key = `${sale.districtCode}|${sale.legalDongName}`;
    const dongCandidates = byDongKey.get(key) ?? [];
    const matched = matchSaleToComplex(sale, dongCandidates);

    if (!matched) {
      unmatchedRows += 1;
      const sampleKey = `${sale.legalDongName}|${sale.aptName}`;
      const existingSample = unmatchedMap.get(sampleKey);
      if (existingSample) {
        existingSample.count += 1;
      } else {
        unmatchedMap.set(sampleKey, {
          legalDongName: sale.legalDongName,
          aptName: sale.aptName,
          roadAddress:
            sale.roadName && sale.roadBuildingNumber
              ? `${sale.roadName} ${sale.roadBuildingNumber}`
              : null,
          jibun: sale.jibun,
          count: 1,
        });
      }
      continue;
    }

    matchedRows += 1;
    const complexId = matched.record.id;

    if (sale.status === 'cancelled') {
      cancelledRows += 1;
      cancelledCountByComplexId.set(
        complexId,
        (cancelledCountByComplexId.get(complexId) ?? 0) + 1
      );
      continue;
    }

    const bucket = activeByComplexId.get(complexId) ?? [];
    bucket.push({
      id: sale.sourceRecordKey,
      contractDate: sale.contractDate,
      exclusiveAreaM2: sale.exclusiveAreaM2,
      floor: sale.floor,
      priceWon: sale.priceWon,
      status: 'active',
    });
    activeByComplexId.set(complexId, bucket);
  }

  let complexesWithSales = 0;
  const updatedComplexes = indexedList.map(({ record }) => {
    const records = [...(activeByComplexId.get(record.id) ?? [])].sort(
      (left, right) =>
        right.contractDate.localeCompare(left.contractDate) ||
        right.priceWon - left.priceWon
    );
    const exclusiveAreasM2 = [
      ...new Set(records.map(item => item.exclusiveAreaM2)),
    ].sort((a, b) => a - b);
    const excludedCancelledCount =
      cancelledCountByComplexId.get(record.id) ?? 0;

    if (records.length > 0) {
      complexesWithSales += 1;
    }

    return {
      ...record,
      sales: {
        status: records.length > 0 ? ('fresh' as const) : ('empty' as const),
        asOfDate,
        sourceLabel: SALES_SOURCE_LABEL,
        exclusiveAreasM2,
        records,
        excludedCancelledCount,
      },
    };
  });

  const unmatchedSamples = [...unmatchedMap.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 20);

  return {
    complexes: updatedComplexes,
    matchedRows,
    unmatchedRows,
    cancelledRows,
    complexesWithSales,
    unmatchedSamples,
  };
}
