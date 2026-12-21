import {
  buildApartmentAreaGroups,
  compareSalesDeterministic,
  matchesAreaFilter,
} from './area-groups.ts';
import type {
  ApartmentAreaFilter,
  ApartmentDetail,
  ApartmentSaleRecord,
  ApartmentSortKey,
  ApartmentSummary,
} from './contract.ts';

export interface ExploreFilterState {
  dong: string;
  areaFilter: ApartmentAreaFilter;
  minPriceWon: number | null;
  maxPriceWon: number | null;
  minHouseholds: number | null;
  maxAgeYears: number | null;
  sortBy: ApartmentSortKey;
}

export const DEFAULT_EXPLORE_FILTER_STATE: ExploreFilterState = {
  dong: 'all',
  areaFilter: 'all',
  minPriceWon: null,
  maxPriceWon: null,
  minHouseholds: null,
  maxAgeYears: null,
  sortBy: 'recent',
};

/** 실거래가를 모르면 결과를 고를 수 없는 조건인지 확인한다. */
export function requiresSalesData(
  filters: Pick<
    ExploreFilterState,
    'areaFilter' | 'minPriceWon' | 'maxPriceWon' | 'sortBy'
  >
): boolean {
  return (
    filters.areaFilter !== 'all' ||
    filters.minPriceWon !== null ||
    filters.maxPriceWon !== null ||
    filters.sortBy === 'price-asc'
  );
}

export interface FilteredApartmentItem {
  complex: ApartmentSummary;
  representativeSale: ApartmentSaleRecord | null;
}

export interface FilterAndSortApartmentsResult {
  items: FilteredApartmentItem[];
  excludedMissingCount: number;
}

export function hasCompleteSalesBaseline(
  complex: Pick<ApartmentSummary, 'saleStatus' | 'salesHasCompleteBaseline'>
): boolean {
  if (complex.salesHasCompleteBaseline !== undefined) {
    return complex.salesHasCompleteBaseline;
  }
  return (
    complex.saleStatus === 'fresh' ||
    complex.saleStatus === 'delayed' ||
    complex.saleStatus === 'empty'
  );
}

function fitsPriceBounds(
  priceWon: number,
  minPriceWon: number | null,
  maxPriceWon: number | null
): boolean {
  if (minPriceWon !== null && priceWon < minPriceWon) return false;
  if (maxPriceWon !== null && priceWon > maxPriceWon) return false;
  return true;
}

function selectFromDayCandidates(
  daySales: readonly ApartmentSaleRecord[],
  minPriceWon: number | null,
  maxPriceWon: number | null
): ApartmentSaleRecord | null {
  const matched = daySales
    .filter(sale => fitsPriceBounds(sale.priceWon, minPriceWon, maxPriceWon))
    .sort(compareSalesDeterministic);
  return matched[0] ?? null;
}

/**
 * 필터 조건에 맞는 단지의 대표 실거래 1건을 고른다.
 * 각 묶음(또는 59㎡대·84㎡대 빠른 선택)의 가장 최근 계약일 거래에만 가격 조건을 적용한다.
 */
export function selectRepresentativeSaleForComplex(
  complex: ApartmentSummary,
  filters: Pick<
    ExploreFilterState,
    'areaFilter' | 'minPriceWon' | 'maxPriceWon'
  >
): ApartmentSaleRecord | null {
  const { areaFilter, minPriceWon, maxPriceWon } = filters;

  if (areaFilter === 'band-59' || areaFilter === 'band-84') {
    const quickBand = complex.quickBandSummaries?.find(
      item => item.bandKey === areaFilter
    );
    if (!quickBand) return null;
    return selectFromDayCandidates(
      quickBand.latestDaySales,
      minPriceWon,
      maxPriceWon
    );
  }

  const groupSummaries = complex.areaGroupSummaries ?? [];
  if (groupSummaries.length === 0) {
    if (!complex.recentSaleSummary) return null;
    if (
      !matchesAreaFilter(complex.recentSaleSummary.latestAreaM2, areaFilter)
    ) {
      return null;
    }
    if (
      !fitsPriceBounds(
        complex.recentSaleSummary.latestPriceWon,
        minPriceWon,
        maxPriceWon
      )
    ) {
      return null;
    }
    return {
      id: `summary-${complex.id}`,
      contractDate: complex.recentSaleSummary.latestContractDate,
      exclusiveAreaM2: complex.recentSaleSummary.latestAreaM2,
      floor: 0,
      priceWon: complex.recentSaleSummary.latestPriceWon,
      status: 'active',
    };
  }

  const candidates: ApartmentSaleRecord[] = [];
  for (const group of groupSummaries) {
    if (areaFilter !== 'all' && group.band !== areaFilter) {
      continue;
    }
    const picked = selectFromDayCandidates(
      group.latestDaySales,
      minPriceWon,
      maxPriceWon
    );
    if (picked) {
      candidates.push(picked);
    }
  }

  candidates.sort(compareSalesDeterministic);
  return candidates[0] ?? null;
}

export function filterAndSortApartments(
  complexes: readonly ApartmentSummary[],
  filters: ExploreFilterState,
  referenceYear: number = 2026
): FilterAndSortApartmentsResult {
  const hasAreaFilter = filters.areaFilter !== 'all';
  const hasPriceFilter =
    filters.minPriceWon !== null || filters.maxPriceWon !== null;
  const hasHouseholdsFilter = filters.minHouseholds !== null;
  const hasAgeFilter = filters.maxAgeYears !== null;

  const items: FilteredApartmentItem[] = [];
  let excludedMissingCount = 0;

  for (const complex of complexes) {
    if (filters.dong !== 'all' && complex.legalDong !== filters.dong) {
      continue;
    }

    let missingRequiredInfo = false;
    if (hasHouseholdsFilter && complex.households === undefined) {
      missingRequiredInfo = true;
    }
    if (hasAgeFilter && complex.approvalYear === undefined) {
      missingRequiredInfo = true;
    }
    if (
      (hasAreaFilter || hasPriceFilter) &&
      !hasCompleteSalesBaseline(complex) &&
      complex.recentSaleSummary === null
    ) {
      // 일부 달만 받았어도 확인된 거래가 있으면 그 거래로 판단한다.
      missingRequiredInfo = true;
    }

    if (missingRequiredInfo) {
      excludedMissingCount += 1;
      continue;
    }

    if (
      filters.minHouseholds !== null &&
      (complex.households ?? 0) < filters.minHouseholds
    ) {
      continue;
    }

    if (filters.maxAgeYears !== null && complex.approvalYear !== undefined) {
      const age = Math.max(0, referenceYear - complex.approvalYear);
      if (age > filters.maxAgeYears) {
        continue;
      }
    }

    const representativeSale = selectRepresentativeSaleForComplex(
      complex,
      filters
    );
    if ((hasAreaFilter || hasPriceFilter) && representativeSale === null) {
      continue;
    }

    items.push({ complex, representativeSale });
  }

  items.sort((left, right) => {
    const a = left.complex;
    const b = right.complex;
    const aRep = left.representativeSale;
    const bRep = right.representativeSale;

    if (filters.sortBy === 'price-asc') {
      const aPrice = aRep ? aRep.priceWon : Number.POSITIVE_INFINITY;
      const bPrice = bRep ? bRep.priceWon : Number.POSITIVE_INFINITY;
      if (aPrice !== bPrice) return aPrice - bPrice;
    } else if (filters.sortBy === 'households-desc') {
      const aH = a.households ?? -1;
      const bH = b.households ?? -1;
      if (aH !== bH) return bH - aH;
    } else {
      // 'recent' (기본): 최근 거래일 내림차순, 거래 없는 단지는 뒤로
      const aDate = aRep?.contractDate ?? '';
      const bDate = bRep?.contractDate ?? '';
      if (aDate !== bDate) {
        if (!aDate) return 1;
        if (!bDate) return -1;
        return bDate.localeCompare(aDate);
      }
      if (aRep && bRep && aRep.priceWon !== bRep.priceWon) {
        return bRep.priceWon - aRep.priceWon;
      }
    }

    return a.name.localeCompare(b.name, 'ko') || a.id.localeCompare(b.id);
  });

  return { items, excludedMissingCount };
}

export type DetailSaleEntryMatchResult =
  | {
      status: 'matched';
      sale: ApartmentSaleRecord;
      areaGroupKey: string | null;
    }
  | {
      status: 'no-sales';
      sale: null;
      areaGroupKey: string | null;
    }
  | {
      status: 'stale-sale';
      sale: null;
      areaGroupKey: null;
    };

/**
 * 카드 → 상세 → 계산 진입 시 카드가 선택한 거래 ID를 상세 응답에서 그대로 이어받는다.
 * 상세 응답에서 해당 거래 ID가 사라졌으면 임의로 다른 거래를 고르지 않고 'stale-sale'로 알린다.
 */
export function selectDetailSaleForEntry(
  detail: Pick<ApartmentDetail, 'sales'>,
  expectedSaleId: string | null
): DetailSaleEntryMatchResult {
  const activeRecords = detail.sales.records.filter(
    record => record.status !== 'cancelled'
  );
  const groups = buildApartmentAreaGroups(activeRecords);

  if (expectedSaleId) {
    const matched = activeRecords.find(record => record.id === expectedSaleId);
    if (!matched) {
      return {
        status: 'stale-sale',
        sale: null,
        areaGroupKey: null,
      };
    }
    const group = groups.find(g => g.areasM2.includes(matched.exclusiveAreaM2));
    return {
      status: 'matched',
      sale: matched,
      areaGroupKey: group?.groupKey ?? null,
    };
  }

  const sorted = [...activeRecords].sort(compareSalesDeterministic);
  const latest = sorted[0] ?? null;
  if (!latest) {
    return {
      status: 'no-sales',
      sale: null,
      areaGroupKey: groups[0]?.groupKey ?? null,
    };
  }

  const group = groups.find(g => g.areasM2.includes(latest.exclusiveAreaM2));
  return {
    status: 'matched',
    sale: latest,
    areaGroupKey: group?.groupKey ?? null,
  };
}

export const TEN_MILLION_WON = 10_000_000;
export const MAX_TEN_MILLION_UNITS = 10_000;

export type TenMillionSingleParseResult =
  | { valid: true; units: number | null; won: number | null }
  | { valid: false; error: string };

export type TenMillionRangeValidationResult =
  | { valid: true; minPriceWon: number | null; maxPriceWon: number | null }
  | { valid: false; error: string };

export function wonToTenMillionInput(won: number | null): string {
  if (won === null) return '';
  return String(Math.round(won / TEN_MILLION_WON));
}

export function formatTenMillionAmountKorean(tenMillionUnits: number): string {
  if (tenMillionUnits <= 0) return '0원';
  const eok = Math.floor(tenMillionUnits / 10);
  const cheon = tenMillionUnits % 10;
  const parts: string[] = [];
  if (eok > 0) parts.push(`${eok.toLocaleString('ko-KR')}억`);
  if (cheon > 0) parts.push(`${cheon}천만`);
  return `${parts.join(' ')} 원`;
}

function formatWonBoundaryCompact(won: number): string {
  const units = Math.round(won / TEN_MILLION_WON);
  const eok = Math.floor(units / 10);
  const cheon = units % 10;
  if (eok > 0 && cheon > 0) return `${eok}억 ${cheon}천만`;
  if (eok > 0) return `${eok}억`;
  if (cheon > 0) return `${cheon}천만`;
  return '0원';
}

export function formatPriceRangeChipLabel(
  minWon: number | null,
  maxWon: number | null
): string {
  if (minWon === null && maxWon === null) return '가격';
  const minLabel = minWon !== null ? formatWonBoundaryCompact(minWon) : '';
  const maxLabel = maxWon !== null ? formatWonBoundaryCompact(maxWon) : '';
  if (minWon !== null && maxWon !== null) return `${minLabel}~${maxLabel}`;
  if (maxWon !== null) return `${maxLabel} 이하`;
  return `${minLabel} 이상`;
}

export function parseTenMillionSingleValue(
  raw: string
): TenMillionSingleParseResult {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return { valid: true, units: null, won: null };
  }
  if (trimmed.startsWith('-')) {
    return { valid: false, error: '0 이상 정수만 입력해 주세요.' };
  }
  if (trimmed.includes('.')) {
    return {
      valid: false,
      error: '소수 없이 1,000만 원 단위 정수로 입력해 주세요. (예: 95)',
    };
  }
  if (!/^\d+$/.test(trimmed)) {
    return { valid: false, error: '숫자만 입력해 주세요. (예: 95)' };
  }
  const units = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(units) || units > MAX_TEN_MILLION_UNITS) {
    return {
      valid: false,
      error: `${MAX_TEN_MILLION_UNITS.toLocaleString('ko-KR')}(1,000억 원) 이하로 입력해 주세요.`,
    };
  }
  return {
    valid: true,
    units,
    won: units * TEN_MILLION_WON,
  };
}

export function validateTenMillionPriceDraft(
  minRaw: string,
  maxRaw: string
): TenMillionRangeValidationResult {
  const minParsed = parseTenMillionSingleValue(minRaw);
  if (!minParsed.valid) {
    return { valid: false, error: `최소 거래가: ${minParsed.error}` };
  }
  const maxParsed = parseTenMillionSingleValue(maxRaw);
  if (!maxParsed.valid) {
    return { valid: false, error: `최대 거래가: ${maxParsed.error}` };
  }
  if (
    minParsed.won !== null &&
    maxParsed.won !== null &&
    minParsed.won > maxParsed.won
  ) {
    return {
      valid: false,
      error: '최소 금액이 최대 금액보다 클 수 없습니다.',
    };
  }
  return {
    valid: true,
    minPriceWon: minParsed.won,
    maxPriceWon: maxParsed.won,
  };
}
