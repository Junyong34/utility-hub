'use client';

import Link from 'next/link';
import * as React from 'react';
import dynamic from 'next/dynamic';
import { ArrowLeft, ChevronDown, Edit3, RotateCcw, Search } from 'lucide-react';
import { parseWonAmount } from '@/shared/domain/money-formatting';
import { useKstDate } from '@/shared/client/use-kst-date';
import { getKstIsoDate } from '@/modules/tools/mortgage-limit-calculator/public';
import {
  consumeHandoff,
  writeHandoff,
  type ApartmentPriceHandoffPayload,
} from '@/shared/client/session-handoff';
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
import { PopoverClose } from '@/shared/ui/popover';
import {
  APARTMENT_LIST_PAGE_SIZE,
  DEFAULT_DISTRICT_CODE,
  DEFAULT_EXPLORE_FILTER_STATE,
  filterAndSortApartments,
  mergeDistrictSales,
  paginateApartmentList,
  requiresSalesData,
  resolveVisibleCountForItem,
  solveApartmentBudget,
  type ApartmentAreaFilter,
  type ApartmentBudget,
  type ApartmentExploreHistoryState,
  matchesApartmentQuery,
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
  ApartmentBudgetForm,
  ApartmentFilterBar,
  ApartmentInfoPopover,
  ApartmentRegionSelect,
  ApartmentSummaryCard,
} from '../ui.ts';
import {
  buildRegionTree,
  type RegionSelection,
} from '../domain/region-picker.ts';
import type { MapView } from './naver-map';
import { clearApartmentCache } from './apartment-cache.ts';
import { readStoredBudget, storeBudget } from './budget-store.ts';
import { writeExploreHistoryState } from './explore-history.ts';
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

/** 가상 키보드가 차지한 높이는 dvh에 반영되지 않는 브라우저도 있다. */
function fitVisibleViewport(sheet: HTMLDivElement | null) {
  const viewport = window.visualViewport;
  if (!sheet || !viewport) return;
  const resize = () => {
    sheet.style.maxHeight = `${Math.max(0, viewport.height - 8)}px`;
    sheet.style.bottom = `${Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)}px`;
  };
  resize();
  viewport.addEventListener('resize', resize);
  viewport.addEventListener('scroll', resize);
  return () => {
    viewport.removeEventListener('resize', resize);
    viewport.removeEventListener('scroll', resize);
  };
}

function subscribeToLayout(notify: () => void) {
  const media = window.matchMedia('(width < 64rem)');
  media.addEventListener('change', notify);
  return () => media.removeEventListener('change', notify);
}

async function fetchDistrict(districtCode: string, signal: AbortSignal) {
  const response = await fetchApartmentSearch({ districtCode }, signal);
  if (
    response.mode !== 'collected' ||
    !response.complexes.length ||
    response.complexes.some(item => item.districtCode !== districtCode)
  ) {
    throw new Error('지역 단지 목록을 확인할 수 없습니다.');
  }
  return response;
}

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

function solveBudget(
  budget: ApartmentBudget | null,
  regionCode: string,
  asOfDate = getKstIsoDate()
) {
  return budget && solveApartmentBudget({ budget, regionCode, asOfDate });
}

/** 예산으로 정한 가격 상한. 예산이 없거나 심사 기준 미확인 시 null, 현금 부족은 0 */
function budgetPriceCap(budget: ApartmentBudget | null, regionCode: string) {
  return solveBudget(budget, regionCode)?.maxPriceWon ?? null;
}

export function ApartmentExploreWorkspace({
  initialSearch,
  initialDistrictCode,
  districts = [],
}: ApartmentExploreWorkspaceProps) {
  const hydrated = useHydrated();
  const asOfDate = useKstDate();
  const [manualPrice, setManualPrice] = React.useState(false);

  const preferSampleData = initialSearch.mode === 'sample';
  const [searchResponse, setSearchResponse] =
    React.useState<ApartmentSearchResponse>(initialSearch);
  // 검색어를 적용하지 않은 현재 지역의 전체 목록
  const [region, setRegion] = React.useState({
    districtCode: initialDistrictCode,
    search: initialSearch,
  });
  const { districtCode } = region;
  const tree = React.useMemo(() => buildRegionTree(districts), [districts]);
  const compact = React.useSyncExternalStore(
    subscribeToLayout,
    () => window.matchMedia('(width < 64rem)').matches,
    () => false
  );
  const [pickerQuery, setPickerQuery] = React.useState<string | null>(null);
  const [restoring, setRestoring] = React.useState(false);
  const restoreRequest = React.useRef<AbortController | null>(null);
  const [fitRegion, setFitRegion] = React.useState(false);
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
  const [budget, setBudget] = React.useState<ApartmentBudget | null>(null);
  const [visibleCount, setVisibleCount] = React.useState(
    APARTMENT_LIST_PAGE_SIZE
  );
  const loadMoreButtonRef = React.useRef<HTMLButtonElement | null>(null);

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
      restoreRequest.current?.abort();
    };
  }, []);

  const confirmedRegionCode =
    region.search.mode === 'sample'
      ? (region.search.complexes[0]?.districtCode ?? '28185')
      : region.districtCode;

  const detail = useApartmentDetail({
    preferSampleData,
    initialDirectInputMode: initialSearch.mode === 'unavailable',
    confirmedRegionCode,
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
    clearManualRegionOverride,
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

  const regionHomeView = React.useMemo(() => {
    if (
      !fitRegion &&
      districtCode === DEFAULT_DISTRICT_CODE &&
      filterState.dong === 'all'
    )
      return null;
    return resolveRegionHomeView(
      filterState.dong === 'all'
        ? regionComplexes
        : regionComplexes.filter(x => x.legalDong === filterState.dong)
    );
  }, [regionComplexes, filterState.dong, districtCode, fitRegion]);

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

  /** 고른 동에 맞는 단지가 없을 때, 같은 조건으로 지역 전체에서 찾은 단지 수 */
  const regionMatchCount = React.useMemo(
    () =>
      filterState.dong === 'all' || filteredResult.items.length > 0
        ? 0
        : filterAndSortApartments(
            mergeDistrictSales(searchResponse.complexes, districtSales.sales),
            { ...filterState, dong: 'all' },
            2026
          ).items.length,
    [
      searchResponse.complexes,
      districtSales.sales,
      filterState,
      filteredResult.items.length,
    ]
  );

  const effectiveVisibleCount = React.useMemo(() => {
    if (!selectedComplexId) return visibleCount;
    return resolveVisibleCountForItem(
      filteredResult.items,
      visibleCount,
      item => item.complex.id === selectedComplexId
    );
  }, [filteredResult.items, selectedComplexId, visibleCount]);

  const listPage = React.useMemo(
    () => paginateApartmentList(filteredResult.items, effectiveVisibleCount),
    [filteredResult.items, effectiveVisibleCount]
  );

  const handleLoadMore = () => {
    const prevCount = effectiveVisibleCount;
    const firstNewId = filteredResult.items[prevCount]?.complex.id ?? null;
    const hadFocusVisible = Boolean(
      loadMoreButtonRef.current?.matches(':focus-visible')
    );
    setVisibleCount(prevCount + APARTMENT_LIST_PAGE_SIZE);
    if (hadFocusVisible && firstNewId) {
      requestAnimationFrame(() => {
        cardRefs.current[firstNewId]?.focus({ preventScroll: true });
      });
    }
  };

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
    if (
      isLiveMode &&
      sales === null &&
      requiresSalesData(filters) &&
      complexes.some(
        item =>
          item.id === activeComplexId &&
          (filters.dong === 'all' || item.legalDong === filters.dong)
      )
    )
      return;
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
      options: {
        closeMissingSelection?: boolean;
        resetPagination?: boolean;
      } = {}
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
        if (options.resetPagination) {
          setVisibleCount(APARTMENT_LIST_PAGE_SIZE);
          listScrollRef.current?.scrollTo({ top: 0 });
        }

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
    // 이미 받은 거래가 있으면 화면에 둔 채로 빠진 달만 다시 조회한다.
    const sales = await districtSales.load(requestedCode, {
      refresh: districtSales.sales !== null,
    });
    if (!sales || districtCodeRef.current !== requestedCode) return;
    setVisibleCount(APARTMENT_LIST_PAGE_SIZE);
    closeSelectionIfHidden(
      searchResponse.complexes,
      filterStateRef.current,
      sales
    );
  };

  // 선택창의 미확정 요청은 현재 목록, 조회 중인 상세와 방문 기록에 영향을 주지 않는다.
  function commitDistrict(code: string, response: ApartmentSearchResponse) {
    searchAbortRef.current?.abort();
    searchSeqRef.current++;
    setIsSearching(false);
    setSearchError(null);
    clearSelection();
    clearManualRegionOverride();
    if (isDirectInputActive()) exitDirectInputMode();
    districtCodeRef.current = code;
    setRegion({ districtCode: code, search: response });
    setSearchResponse(response);
    setVisibleCount(APARTMENT_LIST_PAGE_SIZE);
    districtSalesRef.current = districtSales.restoreFromBrowser(code);
    lastFocusedComplexIdRef.current = null;
    setRestoreMarker(null);
    listScrollRef.current?.scrollTo({ top: 0 });
  }

  function resetMap() {
    savedMapView.current = null;
    setCurrentMapView(null);
    setInitialMapView(null);
    setFitRegion(true);
    setRestoreMarker(null);
  }

  async function chooseRegion(
    { districtCode: code, dong }: RegionSelection,
    signal: AbortSignal
  ) {
    if (code === districtCode) {
      if (dong !== filterState.dong)
        applyFilterUpdate(prev => ({ ...prev, dong }));
      return;
    }
    const response = await fetchDistrict(code, signal);
    if (signal.aborted) return;
    if (dong !== 'all' && !response.complexes.some(x => x.legalDong === dong))
      throw new Error('동 정보가 변경되었습니다.');
    commitDistrict(code, response);
    resetMap();
    setQuery('');
    queryRef.current = '';
    const current = filterStateRef.current;
    // 가격 상한을 따로 고치지 않았다면 새 지역의 대출 기준으로 예산을 다시 맞춘다.
    const followsBudget = budget !== null && !manualPrice;
    const filters = {
      ...current,
      dong,
      maxPriceWon: followsBudget
        ? budgetPriceCap(budget, code)
        : current.maxPriceWon,
    };
    setFilterState(filters);
    filterStateRef.current = filters;
    setMobileView(view =>
      view === 'map' && response.complexes.some(x => x.coordinates)
        ? 'map'
        : 'list'
    );
    if (compact) window.scrollTo({ top: 0 });
    if (requiresSalesData(filters)) void districtSales.load(code);
  }

  async function restoreRegion(
    saved: ApartmentExploreHistoryState,
    mount: boolean
  ) {
    restoreRequest.current?.abort();
    const controller = new AbortController();
    restoreRequest.current = controller;
    setPickerQuery(null);
    setRestoring(false);
    const requested = preferSampleData
      ? initialDistrictCode
      : (saved.districtCode ?? initialDistrictCode);
    const unavailable =
      !preferSampleData && !districts.some(x => x.districtCode === requested);
    const code = unavailable ? initialDistrictCode : requested;
    const switchedDistrict = code !== districtCodeRef.current;
    let response = region.search;
    if (switchedDistrict) {
      setRestoring(true);
      try {
        response = await fetchDistrict(code, controller.signal);
        if (controller.signal.aborted) return;
        commitDistrict(code, response);
      } catch {
        if (!controller.signal.aborted)
          setSearchError(
            '이전 지역을 불러오지 못했습니다. 현재 지역을 유지합니다.'
          );
        return;
      } finally {
        if (!controller.signal.aborted) setRestoring(false);
      }
    }
    const missingDong =
      saved.dong !== 'all' &&
      !response.complexes.some(x => x.legalDong === saved.dong);
    const dong = unavailable || missingDong ? 'all' : saved.dong;
    const fallback = unavailable || missingDong;
    const nextQuery = fallback ? '' : saved.query;
    const storedBudget = mount ? readStoredBudget() : budget;
    if (mount) setBudget(storedBudget);
    const filters: ExploreFilterState = {
      dong,
      areaFilter: saved.areaFilter,
      minPriceWon: mount ? null : filterStateRef.current.minPriceWon,
      maxPriceWon:
        mount || (switchedDistrict && !manualPrice)
          ? budgetPriceCap(storedBudget, code)
          : filterStateRef.current.maxPriceWon,
      minHouseholds: saved.minHouseholds,
      maxAgeYears: saved.maxAgeYears,
      sortBy: saved.sortBy,
    };
    searchAbortRef.current?.abort();
    searchSeqRef.current++;
    setIsSearching(false);
    setQuery(nextQuery);
    queryRef.current = nextQuery;
    const matches = nextQuery.trim()
      ? response.complexes.filter(item =>
          matchesApartmentQuery(item, nextQuery)
        )
      : response.complexes;
    setSearchResponse({
      ...response,
      complexes: matches,
      totalCount: matches.length,
    });
    setSearchError(
      unavailable
        ? '이전에 보던 지역의 자료가 없어 기본 지역을 표시합니다.'
        : missingDong
          ? '이전에 보던 동의 자료가 없어 지역 전체를 표시합니다.'
          : null
    );
    filterStateRef.current = filters;
    setFilterState(filters);
    const targetComplexId = fallback
      ? null
      : (saved.selectedComplexId ?? saved.focusComplexId ?? null);
    const restoredItems = filterAndSortApartments(
      mergeDistrictSales(matches, districtSalesRef.current),
      filters,
      2026
    ).items;
    setVisibleCount(prev => {
      const base =
        mount || fallback || switchedDistrict ? APARTMENT_LIST_PAGE_SIZE : prev;
      if (!targetComplexId) return base;
      return resolveVisibleCountForItem(
        restoredItems,
        base,
        item => item.complex.id === targetComplexId
      );
    });
    const validDetail =
      !unavailable &&
      !missingDong &&
      matches.some(
        x =>
          x.id === saved.selectedComplexId &&
          (dong === 'all' || x.legalDong === dong)
      );
    const nextView =
      (saved.mobileView === 'detail' && !validDetail) ||
      fallback ||
      (saved.mobileView === 'map' &&
        !response.complexes.some(item => item.coordinates))
        ? 'list'
        : saved.mobileView;
    setMobileView(nextView);
    // 복원 중에는 자동 저장을 멈추므로 더 이상 유효하지 않은 기록만 여기서 교체한다.
    if (fallback) {
      writeExploreHistoryState({
        districtCode: code,
        query: nextQuery,
        dong,
        mobileView: nextView,
        selectedComplexId: null,
        selectedAreaGroupKey: null,
        selectedAreaM2: null,
        areaFilter: filters.areaFilter,
        minHouseholds: filters.minHouseholds,
        maxAgeYears: filters.maxAgeYears,
        sortBy: filters.sortBy,
      });
    }
    if (
      fallback ||
      saved.mapView ||
      code !== districtCode ||
      saved.dong !== filterState.dong
    ) {
      savedMapView.current = null;
      const view = fallback ? null : (saved.mapView ?? null);
      setFitRegion(!view);
      setInitialMapView(view);
      setCurrentMapView(view);
    }
    lastFocusedComplexIdRef.current = fallback
      ? null
      : (saved.focusComplexId ?? null);
    if (
      isLiveMode &&
      (requiresSalesData(filters) ||
        (!unavailable && saved.districtSalesLoaded))
    )
      void districtSales.load(code);
    else if (isLiveMode && mount && code === initialDistrictCode)
      districtSalesRef.current = districtSales.restoreFromBrowser(code);
    if (!validDetail) restoreFromPopState(null);
    else if (mount) restoreFromMountHistory(saved);
    else restoreFromPopState(saved);
  }

  // 집값 계산기에서 넘긴 지역과 가격 상한으로 단지를 찾는다.
  const openPriceHandoff = React.useEffectEvent(
    async ({ regionCode, maxPriceWon }: ApartmentPriceHandoffPayload) => {
      // 부채를 모르는 예전 예산이 새로 계산한 가격을 덮어쓰지 않게 한다.
      storeBudget(null);
      const filters = { ...filterStateRef.current, maxPriceWon };
      filterStateRef.current = filters;
      setFilterState(filters);
      if (regionCode === districtCodeRef.current) {
        void districtSales.load(regionCode);
        return;
      }
      const controller = new AbortController();
      restoreRequest.current = controller;
      setRestoring(true);
      try {
        await chooseRegion(
          { districtCode: regionCode, dong: 'all' },
          controller.signal
        );
      } catch {
        if (controller.signal.aborted) return;
        // 다른 지역에 이 가격을 적용하면 틀린 결과가 되므로 상한을 되돌린다.
        const reverted = { ...filterStateRef.current, maxPriceWon: null };
        filterStateRef.current = reverted;
        setFilterState(reverted);
        setSearchError(
          '계산한 지역을 불러오지 못해 기본 지역을 표시합니다. 지역을 다시 골라 주세요.'
        );
      } finally {
        if (!controller.signal.aborted) setRestoring(false);
      }
    }
  );

  // 이 브라우저에서 3일 안에 조회한 실거래가가 있으면 요청 없이 다시 보여준다.
  const restoreDistrictSales = districtSales.restoreFromBrowser;
  const loadSales = districtSales.load;
  React.useEffect(() => {
    if (preferSampleData) return;
    const frame = requestAnimationFrame(() => {
      if (
        !restoreRequest.current &&
        districtCodeRef.current === initialDistrictCode
      ) {
        const handoff = consumeHandoff('zento:apartment-price-handoff:v1');
        if (handoff) {
          void openPriceHandoff(handoff);
          return;
        }
        const storedBudget = readStoredBudget();
        const maxPriceWon = budgetPriceCap(storedBudget, initialDistrictCode);
        setBudget(storedBudget);
        if (maxPriceWon === null) restoreDistrictSales(initialDistrictCode);
        else {
          setFilterState(prev => ({ ...prev, maxPriceWon }));
          void loadSales(initialDistrictCode);
        }
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [initialDistrictCode, loadSales, preferSampleData, restoreDistrictSales]);

  const exploreHistory = useExploreHistory({
    initialComplexes: initialSearch.complexes,
    restoringRegion: restoring,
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
    onRestoreMount: saved => void restoreRegion(saved, true),
    onPopStateRestore: restored => {
      if (restored) void restoreRegion(restored, false);
      else {
        restoreRequest.current?.abort();
        setPickerQuery(null);
        setRestoring(false);
        setMobileView('list');
        restoreFromPopState(null);
      }
    },
    onRestoreMapMarker: setRestoreMarker,
  });

  const applyFilterUpdate = (
    updater: (prev: ExploreFilterState) => ExploreFilterState
  ) => {
    const nextFilters = updater(filterState);
    const changedDong = nextFilters.dong !== filterState.dong;
    if (changedDong) {
      resetMap();
    }
    setVisibleCount(APARTMENT_LIST_PAGE_SIZE);
    listScrollRef.current?.scrollTo({ top: 0 });
    setFilterState(nextFilters);
    filterStateRef.current = nextFilters;

    if (
      isLiveMode &&
      districtSales.sales === null &&
      requiresSalesData(nextFilters)
    ) {
      if (changedDong)
        closeSelectionIfHidden(searchResponse.complexes, nextFilters, null);
      if (!changedDong && districtSales.status !== 'loading')
        void loadDistrictSales();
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

  const budgetResult = React.useMemo(
    () =>
      asOfDate ? solveBudget(budget, confirmedRegionCode, asOfDate) : null,
    [budget, confirmedRegionCode, asOfDate]
  );
  // 필터 초기화는 예산으로 정한 가격 상한까지 지우지 않는다.
  const baseFilters: ExploreFilterState = {
    ...DEFAULT_EXPLORE_FILTER_STATE,
    maxPriceWon: budgetResult?.maxPriceWon ?? null,
  };

  const changeBudget = (nextBudget: ApartmentBudget | null) => {
    setManualPrice(false);
    setBudget(nextBudget);
    storeBudget(nextBudget);
    applyFilterUpdate(prev => ({
      ...prev,
      minPriceWon: null,
      maxPriceWon: budgetPriceCap(nextBudget, confirmedRegionCode),
    }));
  };

  const refreshBudget = React.useEffectEvent(() => {
    if (
      manualPrice ||
      !budget ||
      filterState.maxPriceWon === baseFilters.maxPriceWon
    )
      return;
    applyFilterUpdate(prev => ({
      ...prev,
      maxPriceWon: baseFilters.maxPriceWon,
    }));
  });
  React.useEffect(() => {
    if (asOfDate) refreshBudget();
  }, [asOfDate]);

  const hasActiveFilters =
    (manualPrice && budget !== null) ||
    filterState.dong !== 'all' ||
    filterState.areaFilter !== 'all' ||
    filterState.minPriceWon !== null ||
    filterState.maxPriceWon !== baseFilters.maxPriceWon ||
    filterState.minHouseholds !== null ||
    filterState.maxAgeYears !== null ||
    filterState.sortBy !== DEFAULT_EXPLORE_FILTER_STATE.sortBy;

  const onlyBudgetApplied =
    baseFilters.maxPriceWon !== null &&
    !hasActiveFilters &&
    query.trim() === '';

  const salesNotice =
    districtSales.status === 'loading'
      ? '최근 12개월 실거래가를 불러오는 중이에요.'
      : (districtSales.error ??
        (districtSales.incomplete
          ? '일부 달의 실거래가를 못 불러왔어요. 받은 거래만 보여드려요.'
          : '최근 12개월 거래'));

  const emptyResult = (() => {
    if (districtSales.incomplete && requiresSalesData(filterState))
      return {
        title: '받은 거래 중에는 맞는 단지가 없어요',
        description:
          '일부 달의 실거래가가 빠져 있어요. 다시 불러오면 결과가 달라질 수 있어요.',
      };
    if (regionMatchCount > 0)
      return {
        title: `${filterState.dong}에는 맞는 단지가 없어요`,
        description: `같은 조건으로 ${searchResponse.regionLabel} 전체에는 ${regionMatchCount}곳이 있어요.`,
      };
    if (onlyBudgetApplied)
      return {
        title: '예산 안에서 거래된 단지가 없어요',
        description:
          '최근 12개월 거래가 모두 예산보다 높아요. 다른 지역을 고르거나 예산을 바꿔 보세요.',
      };
    return {
      title: '일치하는 단지를 찾지 못했어요',
      description:
        '검색어나 조건을 초기화하거나, 직접 입력으로 원하는 지역의 매수 자금을 계산할 수 있어요.',
    };
  })();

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
    onChangePriceRange: (minPriceWon, maxPriceWon) => {
      setManualPrice(true);
      applyFilterUpdate(prev => ({ ...prev, minPriceWon, maxPriceWon }));
    },
  });

  function resetSearchAndFilters() {
    queryRef.current = '';
    setQuery('');
    handleResetFilters();
    void runSearch('', { resetPagination: true });
  }

  const handleResetFilters = () => {
    setManualPrice(false);
    filterBar.resetRailAndPriceDraft();
    applyFilterUpdate(() => baseFilters);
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

  const mobileMap =
    compact && mobileView === 'map' && !showMobileDetail && canShowMapArea;
  const regionPicker = isLiveMode ? (
    <ApartmentRegionSelect
      disabled={!hydrated || restoring}
      mobile={compact}
      sheetRef={fitVisibleViewport}
      mapMode={mobileMap}
      tree={tree}
      current={{ districtCode, dong: filterState.dong }}
      openQuery={pickerQuery}
      onOpenChange={setPickerQuery}
      onChoose={chooseRegion}
      onDirectInput={handleEnterDirectInputMode}
      needsSales={requiresSalesData(filterState)}
    />
  ) : null;

  const mapNode = canShowMapArea ? (
    <div
      className={
        mobileView === 'map' && !showMobileDetail
          ? 'min-h-0 w-full flex-1 lg:h-full lg:min-w-0'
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
        regionKey={`${districtCode}/${filterState.dong}`}
        fitRegion={fitRegion}
        onShowList={() => setMobileView('list')}
        waitingForSales={isAwaitingSales}
        onResetFilters={resetSearchAndFilters}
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
          setVisibleCount(prev =>
            resolveVisibleCountForItem(
              filteredResult.items,
              prev,
              item => item.complex.id === id
            )
          );
          handleSelectComplex(id);
          requestAnimationFrame(() => {
            cardRefs.current[id]?.scrollIntoView({ block: 'nearest' });
          });
        }}
        emptyFallback={emptySelectionCard}
      />
    </div>
  ) : null;

  return (
    <div
      className={
        mobileMap
          ? // 상단 헤더(3.5rem)와 하단 메뉴 자리(5.25rem)를 빼 지도 버튼과 저작권 표시가 가리지 않게 한다.
            'relative flex h-[calc(100dvh-8.75rem-env(safe-area-inset-bottom))] w-full flex-col md:h-[calc(100dvh-3.5rem)]'
          : 'relative w-full lg:flex lg:h-full lg:overflow-hidden'
      }
      data-apartment-detail={showMobileDetail || undefined}
      inert={restoring}
    >
      {restoring ? (
        // 목록·지도와 나란히 놓이면 PC에서 목록을 옆으로 밀어내므로 위에 띄운다.
        <p
          role="status"
          className="absolute top-3 left-1/2 z-20 -translate-x-1/2 rounded-full border border-hairline-soft bg-canvas px-3 py-1.5 text-sm shadow-sm"
        >
          이전 지역을 불러오는 중…
        </p>
      ) : null}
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
            {isAwaitingSales ? '목록' : `목록 (${filteredResult.items.length})`}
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

      {mobileMap && regionPicker ? (
        <div className="flex border-b border-hairline-soft bg-canvas px-4 py-2">
          {regionPicker}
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
        <div className="space-y-1.5 border-b border-hairline-soft bg-canvas px-4 py-2 lg:max-h-[75dvh] lg:space-y-2 lg:overflow-y-auto lg:py-3">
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
            <div className="flex shrink-0 items-center gap-1.5">
              {/* 다중 루트 레이아웃 스크립트 격리를 위한 전체 문서 이동 */}
              <a
                href="/home-buying/apartments/report"
                className="inline-flex h-7 items-center rounded-md border border-hairline-soft bg-surface px-2 text-[11px] font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-cream-soft"
              >
                매수 자금 리포트 미리 보기
              </a>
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
          </div>

          <div
            data-testid="explore-region-header-row"
            className="flex items-center justify-between gap-2 text-xs text-muted-foreground"
          >
            {isLiveMode ? (
              mobileMap ? null : (
                regionPicker
              )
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
                        <PopoverClose asChild>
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
                        </PopoverClose>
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
                  void runSearch(nextValue, {
                    closeMissingSelection: true,
                    resetPagination: true,
                  });
                }}
                placeholder={
                  searchResponse.mode === 'sample'
                    ? '단지명·초성(ㅅㅌㄹㅍㅋ)·동 검색'
                    : `${regionComplexes[0]?.districtName ?? '현재 지역'}에서 단지명·초성·주소 검색`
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

          {isLiveMode ? (
            <p className="flex flex-wrap gap-x-1.5 text-xs leading-relaxed text-muted-foreground">
              <span>
                {tree.map(sido => sido.label).join('·')} 단지를 찾을 수 있어요.
              </span>
              {/* 다중 루트 레이아웃 스크립트 격리를 위한 전체 문서 이동 */}
              <a
                href="/home-buying#price"
                className="font-semibold text-primary-text underline underline-offset-4"
              >
                다른 지역은 매매가로 계산
              </a>
            </p>
          ) : null}

          {searchResponse.mode !== 'unavailable' ? (
            <ApartmentBudgetForm
              asOfDate={asOfDate}
              manualPrice={manualPrice}
              onDirectInput={handleEnterDirectInputMode}
              onDetail={data => {
                const buyer = data.get('buyer');
                const cash = parseWonAmount(String(data.get('cash') ?? ''));
                const income = parseWonAmount(String(data.get('income') ?? ''));
                writeHandoff('zento:affordable-budget-handoff:v1', {
                  regionCode: confirmedRegionCode,
                  buyer:
                    buyer === 'first-time' || buyer === 'owner'
                      ? buyer
                      : 'no-house',
                  ...(cash ? { heldCashWon: cash } : {}),
                  ...(income ? { annualIncomeWon: income } : {}),
                });
              }}
              disabled={!hydrated}
              regionName={region.search.regionLabel}
              budget={budget}
              result={budgetResult}
              onApply={changeBudget}
              onClear={() => changeBudget(null)}
            />
          ) : null}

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
            totalFilteredCount={
              isAwaitingSales ? null : filteredResult.items.length
            }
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

          {isLiveMode &&
          (districtSales.sales === null ||
            districtSales.incomplete ||
            districtSales.error) ? (
            <div
              data-testid="district-sales-loader"
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface px-3 py-1.5 text-caption text-muted-foreground"
            >
              <span role={districtSales.error ? 'alert' : 'status'}>
                {salesNotice}
              </span>
              <Button
                type="button"
                size="xs"
                variant="outline"
                className="shrink-0"
                disabled={districtSales.status === 'loading'}
                onClick={() => void loadDistrictSales()}
              >
                {districtSales.error || districtSales.incomplete
                  ? '다시 시도'
                  : '지역 실거래가 불러오기'}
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
                    {emptyResult.title}
                  </CardTitle>
                  <CardDescription>{emptyResult.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  {regionMatchCount > 0 ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        applyFilterUpdate(prev => ({ ...prev, dong: 'all' }))
                      }
                    >
                      {searchResponse.regionLabel} 전체 {regionMatchCount}곳
                      보기
                    </Button>
                  ) : null}
                  {isLiveMode && onlyBudgetApplied ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setPickerQuery('')}
                    >
                      다른 지역 고르기
                    </Button>
                  ) : null}
                  {isLiveMode && query.trim() ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setPickerQuery(query.trim())}
                    >
                      다른 지역에서 찾기
                    </Button>
                  ) : null}
                  {hasActiveFilters || query.trim() !== '' ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={resetSearchAndFilters}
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
            <>
              <div className="divide-y divide-hairline-soft">
                {listPage.visibleItems.map(
                  ({ complex, representativeSale }) => (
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
                  )
                )}
              </div>
              {listPage.hasMore ? (
                <div className="border-t border-hairline-soft bg-canvas px-4 py-3">
                  <Button
                    ref={loadMoreButtonRef}
                    type="button"
                    size="sm"
                    variant="outline"
                    data-testid="explore-list-load-more"
                    className="w-full tabular-nums"
                    onClick={handleLoadMore}
                  >
                    단지 더보기 ({listPage.nextBatchCount}곳 더 ·{' '}
                    {listPage.visibleCount.toLocaleString('ko-KR')}/
                    {listPage.totalCount.toLocaleString('ko-KR')})
                    <ChevronDown aria-hidden="true" className="size-4" />
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </div>
      </section>

      {/* 우측 지도·상세·계산 패널 */}
      <div
        className={
          !directInputMode && mobileView === 'list'
            ? 'hidden lg:flex lg:h-full lg:min-w-0 lg:flex-1 lg:overflow-hidden'
            : mobileMap
              ? 'flex min-h-0 flex-1 flex-col'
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
              key={JSON.stringify(budget)}
              budget={budget}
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
