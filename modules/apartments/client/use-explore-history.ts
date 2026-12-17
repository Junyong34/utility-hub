'use client';

import * as React from 'react';
import {
  DEFAULT_EXPLORE_FILTER_STATE,
  type ApartmentExploreHistoryState,
  type ApartmentMapViewState,
  type ApartmentSummary,
  type ExploreFilterState,
} from '../public.ts';
import {
  readExploreHistoryState,
  writeExploreHistoryState,
} from './explore-history.ts';
import { consumeHeroSelection } from './hero-selection';

export interface UseExploreHistoryOptions {
  initialComplexes: readonly ApartmentSummary[];
  restoringRegion: boolean;
  preferSampleData: boolean;
  query: string;
  districtCode: string;
  districtSalesLoaded: boolean;
  selectedComplexId: string | null;
  selectedAreaGroupKey: string | null;
  selectedAreaM2: number | null;
  filterState: ExploreFilterState;
  mobileView: 'map' | 'list' | 'detail';
  mapView: ApartmentMapViewState | null;
  cardRefs: React.RefObject<Record<string, HTMLButtonElement | null>>;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  lastFocusedComplexIdRef: React.RefObject<string | null>;
  onRestoreMount: (saved: ApartmentExploreHistoryState) => void;
  onPopStateRestore: (restored: ApartmentExploreHistoryState | null) => void;
  onRestoreMapMarker: (complexId: string | null) => void;
}

export function useExploreHistory({
  initialComplexes,
  restoringRegion,
  preferSampleData,
  query,
  districtCode,
  districtSalesLoaded,
  selectedComplexId,
  selectedAreaGroupKey,
  selectedAreaM2,
  filterState,
  mobileView,
  mapView,
  cardRefs,
  searchInputRef,
  lastFocusedComplexIdRef,
  onRestoreMount,
  onPopStateRestore,
  onRestoreMapMarker,
}: UseExploreHistoryOptions) {
  const pushedMobileDetailRef = React.useRef(false);
  const restoringFromHistoryRef = React.useRef(false);

  const onRestoreMountRef = React.useRef(onRestoreMount);
  const onPopStateRestoreRef = React.useRef(onPopStateRestore);
  const onRestoreMapMarkerRef = React.useRef(onRestoreMapMarker);

  React.useEffect(() => {
    onRestoreMountRef.current = onRestoreMount;
    onPopStateRestoreRef.current = onPopStateRestore;
    onRestoreMapMarkerRef.current = onRestoreMapMarker;
  }, [onRestoreMount, onPopStateRestore, onRestoreMapMarker]);

  // 마운트 시 history.state 복원 및 브라우저 뒤로 가기(popstate) 처리
  React.useEffect(() => {
    let saved = readExploreHistoryState();
    const incoming =
      !saved && !preferSampleData ? consumeHeroSelection() : null;
    if (incoming && initialComplexes.some(item => item.id === incoming)) {
      saved = {
        query: '',
        selectedComplexId: incoming,
        selectedAreaGroupKey: null,
        selectedAreaM2: null,
        dong: 'all',
        areaFilter: 'all',
        minHouseholds: null,
        maxAgeYears: null,
        sortBy: DEFAULT_EXPLORE_FILTER_STATE.sortBy,
        mobileView: window.innerWidth < 1024 ? 'detail' : 'list',
        focusComplexId: incoming,
      };
      writeExploreHistoryState(saved, 'replace');
      if (saved.mobileView === 'list')
        requestAnimationFrame(() =>
          cardRefs.current[incoming]?.scrollIntoView({ block: 'nearest' })
        );
    }
    if (saved) {
      restoringFromHistoryRef.current = true;
      onRestoreMountRef.current(saved);
      requestAnimationFrame(() => {
        restoringFromHistoryRef.current = false;
      });
    }

    const handlePopState = () => {
      const restored = readExploreHistoryState();
      pushedMobileDetailRef.current = false;

      if (!restored) {
        onPopStateRestoreRef.current(null);
        return;
      }

      restoringFromHistoryRef.current = true;
      onPopStateRestoreRef.current(restored);

      if (restored.mobileView === 'detail' && restored.selectedComplexId) {
        if (typeof window !== 'undefined' && window.innerWidth < 1024) {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
      } else if (
        restored.mobileView !== 'detail' &&
        typeof window !== 'undefined' &&
        window.innerWidth < 1024
      ) {
        if (restored.mobileView === 'map') {
          onRestoreMapMarkerRef.current(restored.focusComplexId ?? null);
        }
        const scrollTop = restored.listScrollTop ?? 0;
        const targetId =
          restored.focusComplexId ?? lastFocusedComplexIdRef.current;
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            window.scrollTo({ top: scrollTop, behavior: 'auto' });
            if (restored.mobileView === 'map') return;
            const cardEl = targetId ? cardRefs.current[targetId] : null;
            if (cardEl && document.contains(cardEl)) {
              cardEl.focus({ preventScroll: true });
            } else {
              searchInputRef.current?.focus({ preventScroll: true });
            }
          });
        });
      }

      requestAnimationFrame(() => {
        restoringFromHistoryRef.current = false;
      });
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [
    cardRefs,
    initialComplexes,
    lastFocusedComplexIdRef,
    preferSampleData,
    searchInputRef,
  ]);

  // 현재 비금융 탐색 상태를 history.state(URL 미노출)에 동기화
  React.useEffect(() => {
    if (restoringFromHistoryRef.current || restoringRegion) return;
    const previous = readExploreHistoryState();
    const existing =
      previous?.districtCode === districtCode &&
      previous.dong === filterState.dong
        ? previous
        : null;
    writeExploreHistoryState(
      {
        query,
        districtCode,
        districtSalesLoaded,
        selectedComplexId,
        selectedAreaGroupKey,
        selectedAreaM2,
        dong: filterState.dong,
        areaFilter: filterState.areaFilter,
        minHouseholds: filterState.minHouseholds,
        maxAgeYears: filterState.maxAgeYears,
        sortBy: filterState.sortBy,
        mobileView,
        ...(mobileView === 'list' && existing?.listScrollTop !== undefined
          ? { listScrollTop: existing.listScrollTop }
          : {}),
        ...(mobileView === 'list' && existing?.focusComplexId !== undefined
          ? { focusComplexId: existing.focusComplexId }
          : {}),
        ...(mapView ? { mapView } : {}),
      },
      'replace'
    );
  }, [
    restoringRegion,
    query,
    districtCode,
    districtSalesLoaded,
    selectedComplexId,
    selectedAreaGroupKey,
    selectedAreaM2,
    filterState.dong,
    filterState.areaFilter,
    filterState.minHouseholds,
    filterState.maxAgeYears,
    filterState.sortBy,
    mobileView,
    mapView,
  ]);

  const pushMobileDetailHistory = React.useCallback(
    ({
      complexId,
      preservedAreaM2,
      onEnterMobileDetail,
    }: {
      complexId: string;
      preservedAreaM2: number | null;
      onEnterMobileDetail: () => void;
    }) => {
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        const currentScrollTop = Math.max(0, Math.round(window.scrollY));
        writeExploreHistoryState(
          {
            query,
            districtCode,
            districtSalesLoaded,
            selectedComplexId: null,
            selectedAreaGroupKey: null,
            selectedAreaM2: null,
            dong: filterState.dong,
            areaFilter: filterState.areaFilter,
            minHouseholds: filterState.minHouseholds,
            maxAgeYears: filterState.maxAgeYears,
            sortBy: filterState.sortBy,
            mobileView: mobileView === 'map' ? 'map' : 'list',
            listScrollTop: currentScrollTop,
            focusComplexId: complexId,
            ...(mapView ? { mapView } : {}),
          },
          'replace'
        );
        writeExploreHistoryState(
          {
            query,
            districtCode,
            districtSalesLoaded,
            selectedComplexId: complexId,
            selectedAreaGroupKey: null,
            selectedAreaM2: preservedAreaM2,
            dong: filterState.dong,
            areaFilter: filterState.areaFilter,
            minHouseholds: filterState.minHouseholds,
            maxAgeYears: filterState.maxAgeYears,
            sortBy: filterState.sortBy,
            mobileView: 'detail',
            ...(mapView ? { mapView } : {}),
          },
          'push'
        );
        pushedMobileDetailRef.current = true;
        onEnterMobileDetail();
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [
      districtCode,
      districtSalesLoaded,
      filterState.areaFilter,
      filterState.dong,
      filterState.maxAgeYears,
      filterState.minHouseholds,
      filterState.sortBy,
      mapView,
      mobileView,
      query,
    ]
  );

  const goBackFromMobileDetail = React.useCallback(
    (onFallbackToList: () => void) => {
      if (pushedMobileDetailRef.current && typeof window !== 'undefined') {
        window.history.back();
        return;
      }

      onFallbackToList();
      const targetId = lastFocusedComplexIdRef.current;
      requestAnimationFrame(() => {
        const cardEl = targetId ? cardRefs.current[targetId] : null;
        if (cardEl && document.contains(cardEl)) {
          cardEl.focus({ preventScroll: true });
        } else {
          searchInputRef.current?.focus({ preventScroll: true });
        }
      });
    },
    [cardRefs, lastFocusedComplexIdRef, searchInputRef]
  );

  return {
    pushMobileDetailHistory,
    goBackFromMobileDetail,
  };
}
