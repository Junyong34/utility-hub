'use client';

import Link from 'next/link';
import * as React from 'react';
import dynamic from 'next/dynamic';
import { ArrowLeft, Edit3, RotateCcw, Search } from 'lucide-react';
import { useHydrated } from '@/shared/client/use-hydrated';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import {
  DEFAULT_DISTRICT_CODE,
  DEFAULT_EXPLORE_FILTER_STATE,
  filterAndSortApartments,
  mergeDistrictSales,
  requiresSalesData,
  type ApartmentAreaFilter,
  type ApartmentDistrictSalesResponse,
  type ApartmentMapViewState,
  type ApartmentQuickAreaBand,
  type ApartmentSearchResponse,
  type ApartmentSortKey,
  type ApartmentSummary,
  type DistrictIndexEntry,
  type ExploreFilterState,
} from '../public.ts';
import {
  ApartmentFilterBar,
  ApartmentInfoPopover,
  ApartmentRegionSelect,
  ApartmentSummaryCard,
} from '../ui.ts';
import type { MapView } from './naver-map';
import { clearApartmentCache } from './apartment-cache.ts';
import { fetchApartmentSearch } from './api.ts';
import { useApartmentDetail } from './use-apartment-detail.ts';
import { useDistrictSales } from './use-district-sales.ts';
import { useExploreFilterBar } from './use-explore-filter-bar.ts';
import { useExploreHistory } from './use-explore-history.ts';
import { useMapConsent } from './use-map-consent.ts';

const DynamicApartmentDetailAndCalcSection = dynamic(
  () => import('./ApartmentDetailAndCalcSection.tsx'),
  {
    ssr: false,
    loading: () => (
      <div
        data-testid="explore-detail-scroll"
        className="flex-1 lg:overflow-y-auto"
      >
        <div className="mx-auto w-full max-w-[760px] px-4 py-4 sm:px-6 lg:py-5">
          <Card aria-busy="true" aria-label="단지 상세 정보 불러오는 중">
            <CardHeader className="space-y-2 pb-3">
              <div className="h-6 w-48 animate-pulse rounded bg-surface motion-reduce:animate-none" />
              <div className="h-4 w-72 animate-pulse rounded bg-surface motion-reduce:animate-none" />
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="h-9 w-44 animate-pulse rounded bg-surface motion-reduce:animate-none" />
              <div className="h-36 w-full animate-pulse rounded bg-surface motion-reduce:animate-none" />
            </CardContent>
          </Card>
        </div>
      </div>
    ),
  }
);

const DynamicApartmentMap = dynamic(
  () => import('./map-adapter.tsx').then(mod => mod.ApartmentMap),
  { ssr: false }
);

export interface ApartmentExploreWorkspaceProps {
  initialSearch: ApartmentSearchResponse;
  /** initialSearch가 담고 있는 시군구 */
  initialDistrictCode: string;
  /** 단지 목록을 공개한 시군구 */
  districts?: readonly DistrictIndexEntry[];
}

const REGION_HOME_ZOOM = 14;

function median(values: readonly number[]): number {
  const sorted = [...values].sort((left, right) => left - right);
  return sorted[Math.floor(sorted.length / 2)];
}

/** 외딴 단지 하나에 끌려가지 않도록 중앙값을 지역의 기본 위치로 쓴다. */
function resolveRegionHomeView(
  complexes: readonly ApartmentSummary[]
): ApartmentMapViewState | null {
  const points = complexes.flatMap(item => item.coordinates ?? []);
  if (points.length === 0) return null;
  return {
    lat: median(points.map(point => point.lat)),
    lng: median(points.map(point => point.lng)),
    zoom: REGION_HOME_ZOOM,
  };
}

export function ApartmentExploreWorkspace({
  initialSearch,
  initialDistrictCode,
  districts = [],
}: ApartmentExploreWorkspaceProps) {
  const hydrated = useHydrated();
  const preferSampleData = initialSearch.mode === 'sample';
  const [searchResponse, setSearchResponse] =
    React.useState<ApartmentSearchResponse>(initialSearch);
  // 검색어를 적용하지 않은 현재 지역의 전체 목록
  const [region, setRegion] = React.useState({
    districtCode: initialDistrictCode,
    search: initialSearch,
  });
  const [districtCode, setDistrictCode] = React.useState(initialDistrictCode);
  const districtCodeRef = React.useRef(initialDistrictCode);
  const districtSales = useDistrictSales();
  const districtSalesRef = React.useRef<ApartmentDistrictSalesResponse | null>(
    null
  );
  const [query, setQuery] = React.useState('');
  const [isSearching, setIsSearching] = React.useState(false);
  const [searchError, setSearchError] = React.useState<string | null>(null);

  const [filterState, setFilterState] = React.useState<ExploreFilterState>(
    DEFAULT_EXPLORE_FILTER_STATE
  );

  const [mobileView, setMobileView] = React.useState<'map' | 'list' | 'detail'>(
    'list'
  );
  const savedMapView = React.useRef<MapView | null>(null);
  const mapConsent = useMapConsent();
  const [initialMapView, setInitialMapView] =
    React.useState<ApartmentMapViewState | null>(null);
  const [currentMapView, setCurrentMapView] =
    React.useState<ApartmentMapViewState | null>(null);
  const [mapFailed, setMapFailed] = React.useState(false);
  const [restoreMarker, setRestoreMarker] = React.useState<string | null>(null);
  const [listOnlyFallback, setListOnlyFallback] = React.useState(false);

  const searchAbortRef = React.useRef<AbortController | null>(null);
  const searchSeqRef = React.useRef(0);

  const listScrollRef = React.useRef<HTMLDivElement | null>(null);
  const searchInputRef = React.useRef<HTMLInputElement | null>(null);
  const cardRefs = React.useRef<Record<string, HTMLButtonElement | null>>({});
  const lastFocusedComplexIdRef = React.useRef<string | null>(null);
  const filterStateRef = React.useRef<ExploreFilterState>(filterState);
  const queryRef = React.useRef<string>(query);

  React.useEffect(() => {
    filterStateRef.current = filterState;
  }, [filterState]);

  React.useEffect(() => {
    queryRef.current = query;
  }, [query]);

  React.useEffect(() => {
    districtSalesRef.current = districtSales.sales;
  }, [districtSales.sales]);

  const getDistrictCode = React.useCallback(() => districtCodeRef.current, []);
  const hasDistrictSales = React.useCallback(
    () => districtSalesRef.current !== null,
    []
  );

  React.useEffect(() => {
    return () => {
      searchAbortRef.current?.abort();
    };
  }, []);

  const initialManualRegionCode =
    initialSearch.complexes[0]?.districtCode ??
    (initialSearch.mode === 'sample' ? '28185' : initialDistrictCode);

  const detail = useApartmentDetail({
    preferSampleData,
    initialDirectInputMode: initialSearch.mode === 'unavailable',
    initialManualRegionCode,
    getDistrictCode,
    shouldAutoLoadSales: hasDistrictSales,
    onStaleSaleDetected: () => {
      if (hasDistrictSales()) {
        void districtSales.load(districtCodeRef.current, { refresh: true });
      } else {
        void runSearchRef.current(queryRef.current);
      }
    },
  });

  const {
    selectedComplexId,
    selectedDetail,
    isLoadingDetail,
    detailError,
    sectionLoads,
    staleSaleNotice,
    directInputMode,
    selectedAreaGroupKey,
    quickBandScope,
    selectedAreaM2,
    selectedSaleId,
    showAllTrades,
    purchasePriceWon,
    priceFieldVersion,
    priceDefaultText,
    priceSourceLabel,
    priceModified,
    hasViewedPreCalcNotice,
    manualRegionCode,
    loadDetailById,
    loadSection,
    clearSelection,
    selectComplex,
    enterDirectInputMode,
    exitDirectInputMode,
    selectAreaGroup,
    selectAreaRaw,
    selectSalePrice,
    toggleShowAllTrades,
    setSelectedAreaM2,
    updatePrice,
    setManualRegionCode,
    setHasViewedPreCalcNotice,
    restoreFromMountHistory,
    restoreFromPopState,
    isDirectInputActive,
    getSelectedComplexId,
  } = detail;

  const regionComplexes = region.search.complexes;
  const hasAnyCoordinates = React.useMemo(
    () =>
      regionComplexes.some(item => item.coordinates !== null) ||
      searchResponse.complexes.some(item => item.coordinates !== null),
    [regionComplexes, searchResponse.complexes]
  );

  const regionHomeView = React.useMemo(
    () =>
      region.districtCode === DEFAULT_DISTRICT_CODE
        ? null
        : resolveRegionHomeView(region.search.complexes),
    [region]
  );

  const availableDongs = React.useMemo(
    () =>
      [...new Set(regionComplexes.map(item => item.legalDong))].sort((a, b) =>
        a.localeCompare(b, 'ko')
      ),
    [regionComplexes]
  );

  const dongSummaryCounts = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of regionComplexes) {
      counts.set(item.legalDong, (counts.get(item.legalDong) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [regionComplexes]);

  const filteredResult = React.useMemo(
    () =>
      filterAndSortApartments(
        mergeDistrictSales(searchResponse.complexes, districtSales.sales),
        filterState,
        2026
      ),
    [searchResponse.complexes, districtSales.sales, filterState]
  );

  const isLiveMode = searchResponse.mode === 'collected';
  const isAwaitingSales =
    isLiveMode &&
    districtSales.sales === null &&
    requiresSalesData(filterState);

  /** 조건에서 빠진 단지의 상세는 닫는다. 실거래가 조회 전이면 판단을 미룬다. */
  const closeSelectionIfHidden = (
    complexes: readonly ApartmentSummary[],
    filters: ExploreFilterState,
    sales: ApartmentDistrictSalesResponse | null
  ) => {
    const activeComplexId = getSelectedComplexId();
    if (isDirectInputActive() || activeComplexId === null) return;
    if (isLiveMode && sales === null && requiresSalesData(filters)) return;
    const isVisible = filterAndSortApartments(
      mergeDistrictSales(complexes, sales),
      filters,
      2026
    ).items.some(item => item.complex.id === activeComplexId);
    if (isVisible) return;
    clearSelection();
    setMobileView(view => (view === 'detail' ? 'list' : view));
  };
  const closeSelectionIfHiddenRef = React.useRef(closeSelectionIfHidden);
  React.useEffect(() => {
    closeSelectionIfHiddenRef.current = closeSelectionIfHidden;
  });

  const runSearch = React.useCallback(
    async (
      nextQuery: string,
      options: { closeMissingSelection?: boolean } = {}
    ) => {
      searchAbortRef.current?.abort();
      const controller = new AbortController();
      searchAbortRef.current = controller;
      const requestSeq = searchSeqRef.current + 1;
      searchSeqRef.current = requestSeq;

      setIsSearching(true);
      setSearchError(null);

      try {
        const response = await fetchApartmentSearch(
          {
            query: nextQuery,
            ...(preferSampleData
              ? { preferSampleData: true }
              : { districtCode: districtCodeRef.current }),
          },
          controller.signal
        );
        if (searchSeqRef.current !== requestSeq) {
          return;
        }
        setSearchResponse(response);

        if (options.closeMissingSelection) {
          closeSelectionIfHiddenRef.current(
            response.complexes,
            filterStateRef.current,
            districtSalesRef.current
          );
        }
      } catch (error) {
        if ((error as Error).name === 'AbortError') return;
        if (searchSeqRef.current === requestSeq) {
          setSearchError(
            '검색 요청을 처리하지 못했습니다. 다시 시도해 주세요.'
          );
        }
      } finally {
        if (searchSeqRef.current === requestSeq) {
          setIsSearching(false);
        }
      }
    },
    [preferSampleData]
  );

  const runSearchRef = React.useRef(runSearch);
  React.useEffect(() => {
    runSearchRef.current = runSearch;
  }, [runSearch]);

  const loadDistrictSales = async () => {
    const requestedCode = districtCodeRef.current;
    const sales = await districtSales.load(requestedCode);
    if (!sales || districtCodeRef.current !== requestedCode) return;
    closeSelectionIfHidden(
      searchResponse.complexes,
      filterStateRef.current,
      sales
    );
  };

  /** 지역 목록을 바꾼다. 실패하면 직전 지역을 그대로 유지한다. */
  const switchDistrict = async (
    nextCode: string,
    { query: nextQuery = '', loadSales = false } = {}
  ) => {
    searchAbortRef.current?.abort();
    const controller = new AbortController();
    searchAbortRef.current = controller;
    const requestSeq = searchSeqRef.current + 1;
    searchSeqRef.current = requestSeq;

    districtCodeRef.current = nextCode;
    setDistrictCode(nextCode);
    setIsSearching(true);
    setSearchError(null);

    try {
      const response = await fetchApartmentSearch(
        { districtCode: nextCode },
        controller.signal
      );
      if (searchSeqRef.current !== requestSeq) return;
      if (response.mode !== 'collected')
        throw new Error('district-unavailable');
      setRegion({ districtCode: nextCode, search: response });
      setSearchResponse(response);
      setIsSearching(false);

      if (loadSales || requiresSalesData(filterStateRef.current)) {
        void districtSales.load(nextCode);
      } else {
        districtSales.restoreFromBrowser(nextCode);
      }
      if (nextQuery.trim()) void runSearch(nextQuery);
    } catch (error) {
      if (
        (error as Error).name === 'AbortError' ||
        searchSeqRef.current !== requestSeq
      ) {
        return;
      }
      districtCodeRef.current = region.districtCode;
      setDistrictCode(region.districtCode);
      setIsSearching(false);
      setSearchError(
        '선택한 지역의 단지를 불러오지 못했습니다. 다시 선택해 주세요.'
      );
    }
  };

  const handleChangeDistrict = (nextCode: string) => {
    if (nextCode === districtCodeRef.current) return;
    clearSelection();
    setRestoreMarker(null);
    setQuery('');
    queryRef.current = '';
    setFilterState(prev => ({ ...prev, dong: 'all' }));
    filterStateRef.current = { ...filterStateRef.current, dong: 'all' };
    savedMapView.current = null;
    setInitialMapView(null);
    void switchDistrict(nextCode);
  };

  const canRestoreDistrict = (code: string | undefined): code is string =>
    code !== undefined &&
    // 복원 중 요청이 취소된 경우 선택값만 바뀌고 목록은 이전 지역일 수 있다.
    (code !== districtCodeRef.current ||
      (code !== region.districtCode &&
        searchAbortRef.current?.signal.aborted === true)) &&
    districts.some(item => item.districtCode === code);

  // 이 브라우저에서 3일 안에 조회한 실거래가가 있으면 요청 없이 다시 보여준다.
  const restoreDistrictSales = districtSales.restoreFromBrowser;
  React.useEffect(() => {
    if (preferSampleData) return;
    const frame = requestAnimationFrame(() => {
      if (districtCodeRef.current === initialDistrictCode) {
        restoreDistrictSales(initialDistrictCode);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [initialDistrictCode, preferSampleData, restoreDistrictSales]);

  const exploreHistory = useExploreHistory({
    initialComplexes: initialSearch.complexes,
    preferSampleData,
    query,
    districtCode,
    districtSalesLoaded: districtSales.sales !== null,
    selectedComplexId,
    selectedAreaGroupKey,
    selectedAreaM2,
    filterState,
    mobileView,
    mapView: currentMapView,
    cardRefs,
    searchInputRef,
    lastFocusedComplexIdRef,
    onRestoreMount: saved => {
      setQuery(saved.query);
      queryRef.current = saved.query;
      const restoredFilters: ExploreFilterState = {
        dong: saved.dong,
        areaFilter: saved.areaFilter,
        minPriceWon: null,
        maxPriceWon: null,
        minHouseholds: saved.minHouseholds,
        maxAgeYears: saved.maxAgeYears,
        sortBy: saved.sortBy,
      };
      setFilterState(restoredFilters);
      filterStateRef.current = restoredFilters;
      setMobileView(saved.mobileView);
      if (saved.mapView) {
        savedMapView.current = null;
        setInitialMapView(saved.mapView);
        setCurrentMapView(saved.mapView);
      }
      if (saved.focusComplexId) {
        lastFocusedComplexIdRef.current = saved.focusComplexId;
      }

      if (canRestoreDistrict(saved.districtCode)) {
        void switchDistrict(saved.districtCode, {
          query: saved.query,
          loadSales: saved.districtSalesLoaded,
        });
      } else {
        if (saved.query.trim()) {
          void runSearchRef.current(saved.query);
        }
        if (
          isLiveMode &&
          (saved.districtSalesLoaded || requiresSalesData(restoredFilters))
        ) {
          void districtSales.load(districtCodeRef.current);
        }
      }
      restoreFromMountHistory(saved);
    },
    onPopStateRestore: restored => {
      if (!restored) {
        setMobileView('list');
        restoreFromPopState(null);
        return;
      }

      setQuery(restored.query);
      queryRef.current = restored.query;
      setFilterState(prev => ({
        ...prev,
        dong: restored.dong,
        areaFilter: restored.areaFilter,
        minHouseholds: restored.minHouseholds,
        maxAgeYears: restored.maxAgeYears,
        sortBy: restored.sortBy,
      }));
      setMobileView(restored.mobileView);
      if (restored.mapView) {
        savedMapView.current = null;
        setInitialMapView(restored.mapView);
        setCurrentMapView(restored.mapView);
      }
      if (canRestoreDistrict(restored.districtCode)) {
        void switchDistrict(restored.districtCode, {
          query: restored.query,
          loadSales: restored.districtSalesLoaded,
        });
      }
      restoreFromPopState(restored);
    },
    onRestoreMapMarker: setRestoreMarker,
  });

  const applyFilterUpdate = (
    updater: (prev: ExploreFilterState) => ExploreFilterState
  ) => {
    const nextFilters = updater(filterState);
    setFilterState(nextFilters);
    filterStateRef.current = nextFilters;

    if (
      isLiveMode &&
      districtSales.sales === null &&
      requiresSalesData(nextFilters)
    ) {
      if (districtSales.status !== 'loading') void loadDistrictSales();
      return;
    }
    closeSelectionIfHidden(
      searchResponse.complexes,
      nextFilters,
      districtSales.sales
    );
  };

  const handleSelectComplex = (complexId: string) => {
    const matchedItem = filteredResult.items.find(
      item => item.complex.id === complexId
    );
    const activeQuickBand: ApartmentQuickAreaBand | null =
      filterState.areaFilter === 'band-59' ||
      filterState.areaFilter === 'band-84'
        ? filterState.areaFilter
        : null;

    setRestoreMarker(mobileView === 'map' ? complexId : null);
    lastFocusedComplexIdRef.current = complexId;

    const { preservedAreaM2 } = selectComplex(complexId, {
      expectedSaleId: matchedItem?.representativeSale?.id ?? null,
      quickBand: activeQuickBand,
    });

    exploreHistory.pushMobileDetailHistory({
      complexId,
      preservedAreaM2,
      onEnterMobileDetail: () => setMobileView('detail'),
    });
  };

  const handleMobileBackToList = () => {
    exploreHistory.goBackFromMobileDetail(() => {
      setMobileView('list');
    });
  };

  const handleEnterDirectInputMode = () => {
    enterDirectInputMode();

    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileView('detail');
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handleExitDirectInputMode = () => {
    exitDirectInputMode();
    setMobileView('list');
  };

  const showMobileDetail =
    mobileView === 'detail' && (directInputMode || selectedComplexId !== null);

  const hasActiveFilters =
    filterState.dong !== 'all' ||
    filterState.areaFilter !== 'all' ||
    filterState.minPriceWon !== null ||
    filterState.maxPriceWon !== null ||
    filterState.minHouseholds !== null ||
    filterState.maxAgeYears !== null ||
    filterState.sortBy !== DEFAULT_EXPLORE_FILTER_STATE.sortBy;

  const filterBar = useExploreFilterBar({
    minPriceWon: filterState.minPriceWon,
    maxPriceWon: filterState.maxPriceWon,
    layoutDependencies: [
      availableDongs.length,
      filterState.dong,
      filterState.areaFilter,
      filterState.minPriceWon,
      filterState.maxPriceWon,
      filterState.minHouseholds,
      filterState.maxAgeYears,
    ],
    onChangePriceRange: (minPriceWon, maxPriceWon) =>
      applyFilterUpdate(prev => ({ ...prev, minPriceWon, maxPriceWon })),
  });

  const handleResetFilters = () => {
    filterBar.resetRailAndPriceDraft();
    applyFilterUpdate(() => DEFAULT_EXPLORE_FILTER_STATE);
  };

  const regionHeadline =
    searchResponse.mode === 'collected'
      ? `${searchResponse.regionLabel} ${searchResponse.totalCount}곳`
      : searchResponse.mode === 'sample'
        ? `예시 지역 ${searchResponse.totalCount}곳`
        : '자료 준비 중';

  const handleMapViewChange = React.useCallback(
    (nextView: ApartmentMapViewState) => {
      setCurrentMapView(prev => {
        if (
          prev &&
          prev.lat === nextView.lat &&
          prev.lng === nextView.lng &&
          prev.zoom === nextView.zoom
        ) {
          return prev;
        }
        return nextView;
      });
    },
    []
  );

  const mapComplexes = React.useMemo(
    () => filteredResult.items.map(item => item.complex),
    [filteredResult.items]
  );
  const hasActiveWorkspaceSelection =
    directInputMode || selectedComplexId !== null;
  const canShowMapArea = hasAnyCoordinates && !directInputMode && !mapFailed;
  const isMapLive = mapConsent.consented || preferSampleData;

  const emptySelectionCard = (
    <Card data-testid="explore-empty-selection" className="bg-surface">
      <CardHeader>
        <CardTitle className="text-base">
          목록에서 단지를 선택해 주세요
        </CardTitle>
        <CardDescription>
          단지를 선택하면 평형별 최근 실거래·가격 범위·관리비·주변 정보를 보고
          필요한 현금을 계산할 수 있습니다.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {dongSummaryCounts.length > 0 ? (
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">
              동별로 바로 좁혀 보기
            </p>
            <div className="flex flex-wrap gap-2">
              {dongSummaryCounts.map(([dongName, count]) => (
                <Button
                  key={dongName}
                  type="button"
                  size="sm"
                  variant={
                    filterState.dong === dongName ? 'secondary' : 'outline'
                  }
                  onClick={() =>
                    applyFilterUpdate(prev => ({
                      ...prev,
                      dong: prev.dong === dongName ? 'all' : dongName,
                    }))
                  }
                >
                  {dongName} {count}곳
                </Button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2 border-t border-hairline-soft pt-3">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleEnterDirectInputMode}
          >
            <Edit3 aria-hidden="true" className="size-3.5" />
            지역·면적·가격 직접 입력하기
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  const mapNode = canShowMapArea ? (
    <div
      className={
        mobileView === 'map' && !showMobileDetail
          ? 'h-[calc(100dvh-6.5rem)] min-h-[360px] w-full lg:h-full lg:min-w-0 lg:flex-1'
          : isMapLive && !listOnlyFallback
            ? 'hidden lg:block lg:h-full lg:min-w-0 lg:flex-1'
            : !hasActiveWorkspaceSelection
              ? 'hidden lg:block lg:h-full lg:min-w-0 lg:flex-1'
              : 'hidden'
      }
    >
      <DynamicApartmentMap
        fullScreen
        viewRef={savedMapView}
        initialView={initialMapView}
        regionKey={region.districtCode}
        homeView={regionHomeView}
        onViewChange={handleMapViewChange}
        complexes={mapComplexes}
        mode={preferSampleData ? 'placeholder' : 'naver-sdk'}
        consentStatus={mapConsent.status}
        onConsent={() => mapConsent.grant()}
        restoreId={mobileView === 'map' ? restoreMarker : null}
        onFailure={() => {
          setMapFailed(true);
          setMobileView(view => (view === 'map' ? 'list' : view));
        }}
        selectedComplexId={selectedComplexId}
        listOnlyFallback={listOnlyFallback}
        onToggleListOnlyFallback={() => {
          setListOnlyFallback(prev => !prev);
          setMobileView('list');
        }}
        onSelectComplex={id => {
          cardRefs.current[id]?.scrollIntoView({ block: 'nearest' });
          handleSelectComplex(id);
        }}
        emptyFallback={emptySelectionCard}
      />
    </div>
  ) : null;

  return (
    <div className="w-full lg:flex lg:h-full lg:overflow-hidden">
      {/* 모바일 지도/목록 전환 바 */}
      {!directInputMode &&
      !showMobileDetail &&
      hasAnyCoordinates &&
      !mapFailed ? (
        <div
          className="flex items-center gap-2 border-b border-hairline-soft bg-canvas px-4 py-2 lg:hidden"
          role="group"
          aria-label="모바일 탐색 보기 전환"
        >
          <Button
            type="button"
            size="sm"
            variant={mobileView === 'list' ? 'default' : 'outline'}
            aria-pressed={mobileView === 'list'}
            className="flex-1"
            onClick={() => {
              setRestoreMarker(null);
              setMobileView('list');
            }}
          >
            목록 ({filteredResult.items.length})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={mobileView === 'map' ? 'default' : 'outline'}
            aria-pressed={mobileView === 'map'}
            className="flex-1"
            onClick={() => {
              setListOnlyFallback(false);
              setMobileView('map');
            }}
          >
            지도 보기
          </Button>
        </div>
      ) : null}

      {/* 좌측 목록 패널 (데스크톱 380px 고정·독립 스크롤, 모바일 전체 화면) */}
      <section
        aria-label="검색 결과 목록"
        className={
          directInputMode ||
          showMobileDetail ||
          (hasAnyCoordinates && mobileView === 'map')
            ? 'hidden lg:flex lg:h-full lg:w-[380px] lg:shrink-0 lg:flex-col lg:border-r lg:border-hairline-soft lg:bg-canvas'
            : 'flex flex-col lg:h-full lg:w-[380px] lg:shrink-0 lg:border-r lg:border-hairline-soft lg:bg-canvas'
        }
      >
        <div className="space-y-2 border-b border-hairline-soft bg-canvas px-4 py-3 lg:max-h-[75dvh] lg:overflow-y-auto">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <h1 className="break-keep text-base font-bold tracking-tight text-foreground">
                아파트 찾아 자금 계산하기
              </h1>
              {searchResponse.mode === 'sample' ? (
                <Badge variant="cream" className="shrink-0 text-[10px]">
                  가상 예시 데이터
                </Badge>
              ) : null}
            </div>
            <Button
              type="button"
              variant={directInputMode ? 'secondary' : 'outline'}
              size="xs"
              onClick={() => {
                if (directInputMode) {
                  handleExitDirectInputMode();
                } else {
                  handleEnterDirectInputMode();
                }
              }}
              className="shrink-0"
            >
              <Edit3 aria-hidden="true" className="size-3.5" />
              {directInputMode ? '목록으로' : '직접 입력'}
            </Button>
          </div>

          <div
            data-testid="explore-region-header-row"
            className="flex items-center justify-between gap-2 text-xs text-muted-foreground"
          >
            {isLiveMode ? (
              <ApartmentRegionSelect
                disabled={!hydrated}
                districts={districts}
                districtCode={districtCode}
                onChangeDistrict={handleChangeDistrict}
              />
            ) : (
              <span className="font-medium">{regionHeadline}</span>
            )}

            <ApartmentInfoPopover
              triggerLabel="자료 안내"
              title="단지 탐색 자료 안내"
              align="start"
            >
              <dl className="space-y-1.5">
                <div>
                  <dt className="font-medium text-foreground">단지 기준</dt>
                  <dd>
                    {searchResponse.sourceLabel} · 기준일{' '}
                    {searchResponse.asOfDate}
                  </dd>
                </div>
                {isLiveMode ? (
                  <div>
                    <dt className="font-medium text-foreground">
                      실거래가·관리비·주변시설
                    </dt>
                    <dd className="space-y-1.5">
                      <p>
                        {districtSales.sales
                          ? `목록 실거래가 기준일 ${districtSales.sales.asOfDate}. `
                          : ''}
                        버튼을 누를 때 공공데이터를 조회하고, 조회한 자료는 이
                        브라우저에 3일 동안 보관합니다.
                      </p>
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        onClick={() => {
                          clearApartmentCache();
                          districtSales.reset();
                        }}
                      >
                        이 브라우저의 조회 자료 지우기
                      </Button>
                    </dd>
                  </div>
                ) : null}
                <div>
                  <dt className="font-medium text-foreground">
                    개인정보·직접 입력 안내
                  </dt>
                  <dd>
                    검색어·단지 ID·입력 금액은 URL이나 외부로 전송되지 않습니다.
                    관리비나 최근 거래가 없는 단지는 계산 패널에서 직접 입력할
                    수 있습니다.
                  </dd>
                </div>
                {!preferSampleData ? (
                  <div>
                    <dt className="font-medium text-foreground">
                      네이버 지도 연결
                    </dt>
                    <dd className="space-y-1.5">
                      <p>
                        {mapConsent.consented
                          ? '지도 표시 동의가 저장되어 있습니다.'
                          : '아직 지도 표시 전입니다. 동의 후 지도를 볼 수 있습니다.'}
                      </p>
                      {mapConsent.consented ? (
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={() => {
                            mapConsent.revoke();
                            savedMapView.current = null;
                            setInitialMapView(null);
                            setCurrentMapView(null);
                            setMapFailed(false);
                          }}
                        >
                          네이버 지도 동의 철회
                        </Button>
                      ) : null}
                    </dd>
                  </div>
                ) : null}
              </dl>
              <p className="border-t border-hairline-soft pt-2">
                <Link
                  href="/about"
                  className="font-medium text-foreground underline underline-offset-2"
                >
                  공통 수집·운영 기준 보기
                </Link>
              </p>
            </ApartmentInfoPopover>
          </div>

          {mapFailed && (
            <p role="alert" className="text-sm text-muted-foreground">
              지도를 불러오지 못했어요. 목록에서 단지를 선택해 주세요.
            </p>
          )}
          {listOnlyFallback && hasAnyCoordinates && !mapFailed ? (
            <div
              role="status"
              data-testid="map-list-only-banner"
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface px-3 py-1.5 text-caption text-muted-foreground"
            >
              <span>지도 없이 목록만 보고 있어요.</span>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => {
                  setListOnlyFallback(false);
                  if (
                    typeof window !== 'undefined' &&
                    window.innerWidth < 1024
                  ) {
                    setMobileView('map');
                  }
                }}
              >
                지도 다시 보기
              </Button>
            </div>
          ) : null}
          {/* 검색 폼 (고정 높이, 레이아웃 시프트 방지) */}
          <form
            onSubmit={event => {
              event.preventDefault();
            }}
            role="search"
            aria-label="아파트 단지 검색"
          >
            <div className="relative">
              <Label htmlFor="apartment-search-input" className="sr-only">
                단지명, 법정동, 도로명, 지번 검색
              </Label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                ref={searchInputRef}
                disabled={!hydrated}
                id="apartment-search-input"
                type="search"
                value={query}
                onChange={event => {
                  const nextValue = event.target.value;
                  queryRef.current = nextValue;
                  setQuery(nextValue);
                  void runSearch(nextValue, { closeMissingSelection: true });
                }}
                placeholder={
                  searchResponse.mode === 'sample'
                    ? '단지명·초성(ㅅㅌㄹㅍㅋ)·동 검색'
                    : '단지명·초성(ㅁㄱㅇㅂㄹ)·동 검색'
                }
                className="h-10 pe-12 ps-9 text-base md:text-sm"
              />
              {isSearching ? (
                <span
                  role="status"
                  className="pointer-events-none absolute top-1/2 end-3 -translate-y-1/2 text-caption text-muted-foreground"
                >
                  검색 중
                </span>
              ) : null}
            </div>
          </form>

          <ApartmentFilterBar
            resetControl={
              <Button
                type="button"
                size="xs"
                variant="ghost"
                disabled={!hasActiveFilters}
                onClick={handleResetFilters}
                className="h-8 shrink-0 gap-1 rounded-full border border-hairline-soft bg-surface/70 px-2 text-xs text-muted-foreground hover:border-hairline-strong hover:bg-surface hover:text-foreground disabled:opacity-40"
              >
                <RotateCcw aria-hidden="true" className="size-3" />
                <span className="sr-only">필터 </span>초기화
              </Button>
            }
            dongs={availableDongs}
            dong={filterState.dong}
            areaFilter={filterState.areaFilter}
            minPriceWon={filterState.minPriceWon}
            maxPriceWon={filterState.maxPriceWon}
            minHouseholds={filterState.minHouseholds}
            maxAgeYears={filterState.maxAgeYears}
            sortBy={filterState.sortBy}
            totalFilteredCount={filteredResult.items.length}
            excludedMissingCount={
              isAwaitingSales ? 0 : filteredResult.excludedMissingCount
            }
            railRef={filterBar.railRef}
            canScrollPrev={filterBar.canScrollPrev}
            canScrollNext={filterBar.canScrollNext}
            onRailScroll={filterBar.updateScrollEdges}
            onScrollRailStep={filterBar.scrollRailStep}
            onRailFocusCapture={filterBar.handleRailFocusCapture}
            onRailMouseDown={filterBar.handleRailMouseDown}
            pricePopoverOpen={filterBar.pricePopoverOpen}
            minPriceDraft={filterBar.minDraft}
            maxPriceDraft={filterBar.maxDraft}
            priceValidationError={filterBar.priceError}
            onPricePopoverOpenChange={filterBar.handlePricePopoverOpenChange}
            onChangeMinPriceDraft={filterBar.setMinDraft}
            onChangeMaxPriceDraft={filterBar.setMaxDraft}
            onFillPricePreset={filterBar.handleFillPricePreset}
            onApplyPriceDraft={filterBar.handleApplyPriceDraft}
            onCancelPriceDraft={filterBar.handleCancelPriceDraft}
            onChangeDong={dong =>
              applyFilterUpdate(prev => ({ ...prev, dong }))
            }
            onChangeAreaFilter={(areaFilter: ApartmentAreaFilter) =>
              applyFilterUpdate(prev => ({ ...prev, areaFilter }))
            }
            onChangeMinHouseholds={minHouseholds =>
              applyFilterUpdate(prev => ({ ...prev, minHouseholds }))
            }
            onChangeMaxAgeYears={maxAgeYears =>
              applyFilterUpdate(prev => ({ ...prev, maxAgeYears }))
            }
            onChangeSortBy={(sortBy: ApartmentSortKey) =>
              applyFilterUpdate(prev => ({ ...prev, sortBy }))
            }
          />

          {isLiveMode && districtSales.sales === null ? (
            <div
              data-testid="district-sales-loader"
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface px-3 py-1.5 text-caption text-muted-foreground"
            >
              <span role={districtSales.error ? 'alert' : 'status'}>
                {districtSales.status === 'loading'
                  ? '최근 12개월 실거래가를 불러오는 중이에요.'
                  : (districtSales.error ?? '최근 12개월 거래')}
              </span>
              <Button
                type="button"
                size="xs"
                variant="outline"
                className="shrink-0"
                disabled={districtSales.status === 'loading'}
                onClick={() => void loadDistrictSales()}
              >
                {districtSales.error ? '다시 시도' : '지역 실거래가 불러오기'}
              </Button>
            </div>
          ) : null}

          {searchError ? (
            <p role="alert" className="text-xs font-medium text-destructive">
              {searchError}
            </p>
          ) : null}
        </div>

        {/* 독립 스크롤 목록 */}
        <div
          ref={listScrollRef}
          data-testid="explore-list-scroll"
          className="explore-list-scrollbar lg:flex-1 lg:overflow-y-auto"
        >
          {searchResponse.mode === 'unavailable' ? (
            <div className="p-4">
              <Card className="bg-surface">
                <CardHeader>
                  <CardTitle className="text-base">
                    단지 자료를 준비하고 있습니다
                  </CardTitle>
                  <CardDescription>
                    운영 환경에서는 가상 단지를 노출하지 않아요. 직접 입력에서
                    지역과 매수 희망가를 입력해 바로 계산할 수 있습니다.
                  </CardDescription>
                </CardHeader>
              </Card>
            </div>
          ) : isAwaitingSales ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              실거래가를 불러오면 조건에 맞는 단지를 보여드려요.
            </p>
          ) : filteredResult.items.length === 0 ? (
            <div className="p-4">
              <Card className="bg-surface">
                <CardHeader>
                  <CardTitle className="text-base">
                    일치하는 단지를 찾지 못했어요
                  </CardTitle>
                  <CardDescription>
                    검색어나 조건을 초기화하거나, 직접 입력으로 원하는 지역의
                    매수 자금을 계산할 수 있어요.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  {hasActiveFilters || query.trim() !== '' ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        queryRef.current = '';
                        setQuery('');
                        filterBar.resetRailAndPriceDraft();
                        applyFilterUpdate(() => DEFAULT_EXPLORE_FILTER_STATE);
                        void runSearch('');
                      }}
                    >
                      조건 초기화
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleEnterDirectInputMode}
                  >
                    지역·면적·가격 직접 입력하기
                  </Button>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="divide-y divide-hairline-soft">
              {filteredResult.items.map(({ complex, representativeSale }) => (
                <ApartmentSummaryCard
                  key={complex.id}
                  complex={complex}
                  representativeSale={representativeSale}
                  selected={selectedComplexId === complex.id}
                  onSelect={handleSelectComplex}
                  buttonRef={el => {
                    cardRefs.current[complex.id] = el;
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 우측 지도·상세·계산 패널 */}
      <div
        className={
          !directInputMode && mobileView === 'list'
            ? 'hidden lg:flex lg:h-full lg:min-w-0 lg:flex-1 lg:overflow-hidden'
            : 'flex min-h-[calc(100dvh-3.5rem)] flex-col lg:h-full lg:min-h-0 lg:min-w-0 lg:flex-1 lg:flex-row lg:overflow-hidden'
        }
      >
        {showMobileDetail ? (
          <div className="sticky top-14 z-30 flex h-12 items-center justify-between gap-2 border-b border-hairline-soft bg-canvas/95 px-4 backdrop-blur lg:hidden">
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={
                directInputMode
                  ? handleExitDirectInputMode
                  : handleMobileBackToList
              }
            >
              <ArrowLeft aria-hidden="true" className="size-3.5" />
              {restoreMarker && !directInputMode
                ? '지도로 돌아가기'
                : '검색 목록으로'}
            </Button>
            <span className="truncate text-xs font-medium text-muted-foreground">
              기준일 {searchResponse.asOfDate}
            </span>
          </div>
        ) : null}

        {mapNode}

        {hasActiveWorkspaceSelection ? (
          <div
            className={
              canShowMapArea && isMapLive && !listOnlyFallback
                ? showMobileDetail
                  ? 'flex flex-1 flex-col lg:h-full lg:w-[480px] lg:flex-none lg:shrink-0 lg:overflow-hidden lg:border-l lg:border-hairline-soft lg:bg-canvas'
                  : 'hidden lg:flex lg:h-full lg:w-[480px] lg:flex-none lg:shrink-0 lg:flex-col lg:overflow-hidden lg:border-l lg:border-hairline-soft lg:bg-canvas'
                : showMobileDetail
                  ? 'flex flex-1 flex-col lg:h-full lg:min-w-0 lg:overflow-hidden'
                  : 'hidden lg:flex lg:h-full lg:min-w-0 lg:flex-1 lg:flex-col lg:overflow-hidden'
            }
          >
            <DynamicApartmentDetailAndCalcSection
              searchMode={searchResponse.mode}
              searchSourceLabel={searchResponse.sourceLabel}
              searchAsOfDate={searchResponse.asOfDate}
              directInputMode={directInputMode}
              selectedComplexId={selectedComplexId}
              selectedDetail={selectedDetail}
              isLoadingDetail={isLoadingDetail}
              detailError={detailError}
              sectionLoads={sectionLoads}
              staleSaleNotice={staleSaleNotice}
              mobileView={mobileView}
              selectedAreaGroupKey={selectedAreaGroupKey}
              quickBandScope={quickBandScope}
              selectedAreaM2={selectedAreaM2}
              selectedSaleId={selectedSaleId}
              showAllTrades={showAllTrades}
              purchasePriceWon={purchasePriceWon}
              priceFieldVersion={priceFieldVersion}
              priceDefaultText={priceDefaultText}
              priceSourceLabel={priceSourceLabel}
              priceModified={priceModified}
              manualRegionCode={manualRegionCode}
              hasViewedPreCalcNotice={hasViewedPreCalcNotice}
              onRetryDetail={() => {
                if (selectedComplexId) {
                  void loadDetailById(selectedComplexId);
                }
              }}
              onLoadSection={section => void loadSection(section)}
              onEnterDirectInput={handleEnterDirectInputMode}
              onSelectAreaGroup={selectAreaGroup}
              onSelectAreaRaw={selectAreaRaw}
              onSelectSalePrice={selectSalePrice}
              onToggleShowAllTrades={toggleShowAllTrades}
              onChangeAreaM2={setSelectedAreaM2}
              onChangePrice={updatePrice}
              onChangeManualRegionCode={setManualRegionCode}
              onSetHasViewedPreCalcNotice={setHasViewedPreCalcNotice}
            />
          </div>
        ) : !canShowMapArea ? (
          <div
            data-testid="explore-detail-scroll"
            className="flex-1 lg:overflow-y-auto"
          >
            <div className="mx-auto w-full max-w-[760px] space-y-5 px-4 py-4 sm:px-6 lg:py-5">
              {emptySelectionCard}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
