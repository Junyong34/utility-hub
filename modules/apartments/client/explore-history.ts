'use client';

import type {
  ApartmentAreaFilter,
  ApartmentExploreHistoryState,
  ApartmentMapViewState,
  ApartmentSortKey,
} from '../domain/contract.ts';
import { DISTRICT_CODE_PATTERN } from '../domain/district-directory.ts';

const HISTORY_STATE_KEY = 'zentoApartmentExplore';

const AREA_FILTERS: readonly ApartmentAreaFilter[] = [
  'all',
  'le60',
  'gt60-le85',
  'gt85',
  'band-59',
  'band-84',
];

const SORT_KEYS: readonly ApartmentSortKey[] = [
  'recent',
  'price-asc',
  'households-desc',
];

const MOBILE_VIEWS = ['map', 'list', 'detail'] as const;

function isOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[]
): value is T {
  return typeof value === 'string' && allowed.some(item => item === value);
}

function isNonNegativePositiveNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function sanitizeMapView(raw: unknown): ApartmentMapViewState | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return null;
  }

  const candidate = raw as Record<string, unknown>;
  const { lat, lng, zoom } = candidate;
  if (
    typeof lat !== 'number' ||
    !Number.isFinite(lat) ||
    lat < -90 ||
    lat > 90 ||
    typeof lng !== 'number' ||
    !Number.isFinite(lng) ||
    lng < -180 ||
    lng > 180 ||
    typeof zoom !== 'number' ||
    !Number.isFinite(zoom) ||
    zoom < 6 ||
    zoom > 21
  ) {
    return null;
  }

  return {
    lat: Math.round(lat * 1_000_000) / 1_000_000,
    lng: Math.round(lng * 1_000_000) / 1_000_000,
    zoom: Math.round(zoom),
  };
}

/**
 * history.state에 저장·복원할 수 있는 비금융 탐색 상태만 추출한다.
 * 매수 희망가, 대출액, 가격 출처 등 개인·금융 입력값은 버리고 누락 필터는 기본값으로 채운다.
 */
export function sanitizeExploreHistoryState(
  raw: unknown
): ApartmentExploreHistoryState | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return null;
  }

  const candidate = raw as Record<string, unknown>;
  if (typeof candidate.query !== 'string') {
    return null;
  }

  const selectedComplexId =
    typeof candidate.selectedComplexId === 'string' &&
    candidate.selectedComplexId.trim() !== ''
      ? candidate.selectedComplexId.trim()
      : null;

  const selectedAreaGroupKey =
    typeof candidate.selectedAreaGroupKey === 'string' &&
    candidate.selectedAreaGroupKey.trim() !== ''
      ? candidate.selectedAreaGroupKey.trim()
      : null;

  const selectedAreaM2 = isNonNegativePositiveNumber(candidate.selectedAreaM2)
    ? candidate.selectedAreaM2
    : null;

  const dong =
    typeof candidate.dong === 'string' && candidate.dong.trim() !== ''
      ? candidate.dong.trim()
      : 'all';

  const areaFilter: ApartmentAreaFilter = isOneOf(
    candidate.areaFilter,
    AREA_FILTERS
  )
    ? candidate.areaFilter
    : 'all';

  const minHouseholds =
    isNonNegativePositiveNumber(candidate.minHouseholds) &&
    Number.isInteger(candidate.minHouseholds)
      ? candidate.minHouseholds
      : null;

  const maxAgeYears =
    isNonNegativePositiveNumber(candidate.maxAgeYears) &&
    Number.isInteger(candidate.maxAgeYears)
      ? candidate.maxAgeYears
      : null;

  const sortBy: ApartmentSortKey = isOneOf(candidate.sortBy, SORT_KEYS)
    ? candidate.sortBy
    : 'recent';

  const mobileView = isOneOf(candidate.mobileView, MOBILE_VIEWS)
    ? candidate.mobileView
    : 'list';

  const sanitized: ApartmentExploreHistoryState = {
    query: candidate.query,
    selectedComplexId,
    selectedAreaGroupKey,
    selectedAreaM2,
    dong,
    areaFilter,
    minHouseholds,
    maxAgeYears,
    sortBy,
    mobileView,
  };

  if (
    typeof candidate.districtCode === 'string' &&
    DISTRICT_CODE_PATTERN.test(candidate.districtCode)
  ) {
    sanitized.districtCode = candidate.districtCode;
  }

  if (candidate.districtSalesLoaded === true) {
    sanitized.districtSalesLoaded = true;
  }

  if (isNonNegativeNumber(candidate.listScrollTop)) {
    sanitized.listScrollTop = Math.round(candidate.listScrollTop);
  }

  if (
    candidate.focusComplexId === null ||
    (typeof candidate.focusComplexId === 'string' &&
      candidate.focusComplexId.trim() !== '')
  ) {
    sanitized.focusComplexId =
      typeof candidate.focusComplexId === 'string'
        ? candidate.focusComplexId.trim()
        : null;
  }

  const sanitizedMapView = sanitizeMapView(candidate.mapView);
  if (sanitizedMapView) {
    sanitized.mapView = sanitizedMapView;
  }

  return sanitized;
}

export function readExploreHistoryState(): ApartmentExploreHistoryState | null {
  if (typeof window === 'undefined') return null;

  const state = window.history.state;
  if (typeof state !== 'object' || state === null) {
    return null;
  }

  const nested = (state as Record<string, unknown>)[HISTORY_STATE_KEY];
  return sanitizeExploreHistoryState(nested);
}

export function writeExploreHistoryState(
  exploreState: ApartmentExploreHistoryState,
  mode: 'replace' | 'push' = 'replace'
): void {
  if (typeof window === 'undefined') return;

  const sanitized = sanitizeExploreHistoryState(exploreState);
  if (!sanitized) return;

  const currentState =
    typeof window.history.state === 'object' && window.history.state !== null
      ? (window.history.state as Record<string, unknown>)
      : {};

  const nextState = {
    ...currentState,
    [HISTORY_STATE_KEY]: sanitized,
  };

  if (mode === 'push') {
    window.history.pushState(nextState, '');
  } else {
    window.history.replaceState(nextState, '');
  }
}
