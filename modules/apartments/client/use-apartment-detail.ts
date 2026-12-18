'use client';

import * as React from 'react';
import { formatNumberWithCommas } from '@/shared/domain/money-formatting';
import {
  buildApartmentAreaGroups,
  hasCompleteSalesBaseline,
  mergeSectionPayload,
  resolveDirectInputRegionCode,
  selectDetailSaleForEntry,
  type ApartmentDetail,
  type ApartmentExploreHistoryState,
  type ApartmentQuickAreaBand,
  type ApartmentSaleRecord,
  type ApartmentSectionKey,
  type ApartmentSectionPayload,
} from '../public.ts';
import {
  fetchApartmentDetail,
  fetchApartmentSection,
  getLiveDataErrorMessage,
} from './api.ts';
import {
  readApartmentCache,
  sectionCacheKey,
  writeApartmentCache,
} from './apartment-cache.ts';

const SECTION_KEYS: readonly ApartmentSectionKey[] = [
  'sales',
  'managementFee',
  'facilities',
];

export interface SectionLoadState {
  loading: boolean;
  error: string | null;
}

export type SectionLoadStates = Partial<
  Record<ApartmentSectionKey, SectionLoadState>
>;

/** 브라우저에 남은 구역을 채운다. 목록에서 고른 거래가 없는 실거래 자료는 쓰지 않는다. */
function restoreCachedSections(
  complex: ApartmentDetail,
  districtCode: string,
  expectedSaleId: string | null
): ApartmentDetail {
  return SECTION_KEYS.reduce((detail, section) => {
    if (detail[section].status !== 'deferred') return detail;
    const payload = readApartmentCache<ApartmentSectionPayload>(
      sectionCacheKey(districtCode, complex.id, section)
    );
    if (payload?.section !== section) return detail;
    if (
      payload.section === 'sales' &&
      expectedSaleId &&
      !payload.sales.records.some(record => record.id === expectedSaleId)
    ) {
      return detail;
    }
    return mergeSectionPayload(detail, payload);
  }, complex);
}

export interface LoadApartmentDetailOptions {
  expectedSaleId?: string | null;
  quickBand?: ApartmentQuickAreaBand | null;
  preferredAreaGroupKey?: string | null;
  preferredAreaM2?: number | null;
}

export interface UseApartmentDetailOptions {
  preferSampleData: boolean;
  initialDirectInputMode: boolean;
  confirmedRegionCode: string;
  getDistrictCode: () => string;
  /** 목록 실거래가를 이미 조회했으면 상세 실거래도 이어서 보여준다. */
  shouldAutoLoadSales: () => boolean;
  onStaleSaleDetected?: () => void;
}

export function useApartmentDetail({
  preferSampleData,
  initialDirectInputMode,
  confirmedRegionCode,
  getDistrictCode,
  shouldAutoLoadSales,
  onStaleSaleDetected,
}: UseApartmentDetailOptions) {
  const [selectedComplexId, setSelectedComplexId] = React.useState<
    string | null
  >(null);
  const [selectedDetail, setSelectedDetail] =
    React.useState<ApartmentDetail | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = React.useState(false);
  const [detailError, setDetailError] = React.useState<string | null>(null);
  const [sectionLoads, setSectionLoads] = React.useState<SectionLoadStates>({});
  const [staleSaleNotice, setStaleSaleNotice] = React.useState(false);
  const [directInputMode, setDirectInputMode] = React.useState(
    initialDirectInputMode
  );

  // 선택 평형·거래·가격 입력 상태 (메모리 전용, history.state 미저장)
  const [selectedAreaGroupKey, setSelectedAreaGroupKey] = React.useState<
    string | null
  >(null);
  const [quickBandScope, setQuickBandScope] =
    React.useState<ApartmentQuickAreaBand | null>(null);
  const [selectedAreaM2, setSelectedAreaM2] = React.useState<number | null>(
    null
  );
  const [selectedSaleId, setSelectedSaleId] = React.useState<string | null>(
    null
  );
  const [showAllTrades, setShowAllTrades] = React.useState(false);
  const [purchasePriceWon, setPurchasePriceWon] = React.useState<number>(0);
  const [priceFieldVersion, setPriceFieldVersion] = React.useState(0);
  const [priceDefaultText, setPriceDefaultText] = React.useState<string>('');
  const [priceSourceLabel, setPriceSourceLabel] = React.useState<string>('');
  const [priceModified, setPriceModified] = React.useState<boolean>(false);
  const [hasViewedPreCalcNotice, setHasViewedPreCalcNotice] =
    React.useState(false);
  const [manualRegionOverride, setManualRegionOverride] = React.useState<
    string | null
  >(null);
  const manualRegionCode = resolveDirectInputRegionCode({
    confirmedDistrictCode: confirmedRegionCode,
    manualOverrideRegionCode: manualRegionOverride,
  });
  const setManualRegionCode = React.useCallback((regionCode: string) => {
    setManualRegionOverride(regionCode);
  }, []);
  const clearManualRegionOverride = React.useCallback(() => {
    setManualRegionOverride(null);
  }, []);

  const detailAbortRef = React.useRef<AbortController | null>(null);
  const detailSeqRef = React.useRef(0);
  const activeComplexIdRef = React.useRef<string | null>(null);
  const directInputModeRef = React.useRef<boolean>(initialDirectInputMode);
  const selectedComplexIdRef = React.useRef<string | null>(selectedComplexId);
  const onStaleSaleDetectedRef = React.useRef(onStaleSaleDetected);
  const priceModifiedRef = React.useRef(priceModified);
  const entryOptionsRef = React.useRef<LoadApartmentDetailOptions>({});

  React.useEffect(() => {
    priceModifiedRef.current = priceModified;
  }, [priceModified]);

  React.useEffect(() => {
    selectedComplexIdRef.current = selectedComplexId;
  }, [selectedComplexId]);

  React.useEffect(() => {
    onStaleSaleDetectedRef.current = onStaleSaleDetected;
  }, [onStaleSaleDetected]);

  React.useEffect(() => {
    return () => {
      detailAbortRef.current?.abort();
    };
  }, []);

  const resetPriceAndSelectionState = React.useCallback((sourceLabel = '') => {
    setSelectedAreaGroupKey(null);
    setQuickBandScope(null);
    setSelectedSaleId(null);
    setSelectedAreaM2(null);
    setShowAllTrades(false);
    setPurchasePriceWon(0);
    setPriceDefaultText('');
    setPriceFieldVersion(v => v + 1);
    setPriceSourceLabel(sourceLabel);
    setPriceModified(false);
    setHasViewedPreCalcNotice(false);
  }, []);

  /** 확인된 실거래에서 전용면적과 매수 희망가 기본값을 고른다. */
  const applySalesToSelection = React.useCallback(
    (
      complex: Pick<ApartmentDetail, 'sales'>,
      options: LoadApartmentDetailOptions
    ) => {
      const groups = buildApartmentAreaGroups(complex.sales.records);
      const coverageState = complex.sales.coverage?.state ?? 'unverified';
      const hasBaseline = hasCompleteSalesBaseline({
        saleStatus: complex.sales.status,
        salesHasCompleteBaseline:
          coverageState === 'complete' ||
          complex.sales.coverage?.lastCompleteAsOfDate !== null ||
          (coverageState === 'unverified' &&
            (complex.sales.status === 'fresh' ||
              complex.sales.status === 'delayed' ||
              complex.sales.records.length > 0)),
      });

      if (complex.sales.status === 'deferred') {
        setQuickBandScope(options.quickBand ?? null);
        setSelectedAreaM2(options.preferredAreaM2 ?? null);
        return;
      }

      if (!hasBaseline) {
        setQuickBandScope(options.quickBand ?? null);
        setSelectedAreaGroupKey(groups[0]?.groupKey ?? null);
        setSelectedAreaM2(
          options.preferredAreaM2 ?? complex.sales.exclusiveAreasM2[0] ?? null
        );
        setSelectedSaleId(null);
        setPurchasePriceWon(0);
        setPriceDefaultText('');
        setPriceFieldVersion(v => v + 1);
        setPriceSourceLabel('실거래 확인 보류 — 매수 희망가 직접 입력');
        setPriceModified(false);
        return;
      }

      const entryMatch = selectDetailSaleForEntry(
        complex,
        options.expectedSaleId ?? null
      );

      if (entryMatch.status === 'stale-sale') {
        setStaleSaleNotice(true);
        setQuickBandScope(null);
        setSelectedAreaGroupKey(groups[0]?.groupKey ?? null);
        setSelectedAreaM2(complex.sales.exclusiveAreasM2[0] ?? null);
        setSelectedSaleId(null);
        setPurchasePriceWon(0);
        setPriceDefaultText('');
        setPriceFieldVersion(v => v + 1);
        setPriceSourceLabel('거래 변동 확인 중 — 거래를 다시 선택해 주세요');
        setPriceModified(false);
        onStaleSaleDetectedRef.current?.();
        return;
      }

      if (entryMatch.status === 'matched') {
        let chosenSale = entryMatch.sale;
        let chosenGroupKey = entryMatch.areaGroupKey;

        if (!options.expectedSaleId && options.preferredAreaGroupKey) {
          const preferredGroup = groups.find(
            g => g.groupKey === options.preferredAreaGroupKey
          );
          if (preferredGroup?.latestDaySales[0]) {
            chosenSale = preferredGroup.latestDaySales[0];
            chosenGroupKey = preferredGroup.groupKey;
          }
        } else if (!options.expectedSaleId && options.preferredAreaM2) {
          const matchingByArea = complex.sales.records.find(
            r => r.exclusiveAreaM2 === options.preferredAreaM2
          );
          if (matchingByArea) {
            chosenSale = matchingByArea;
            chosenGroupKey =
              groups.find(g =>
                g.areasM2.includes(matchingByArea.exclusiveAreaM2)
              )?.groupKey ?? chosenGroupKey;
          }
        }

        setQuickBandScope(options.quickBand ?? null);
        setSelectedAreaGroupKey(chosenGroupKey);
        setSelectedAreaM2(chosenSale.exclusiveAreaM2);
        setSelectedSaleId(chosenSale.id);
        setPurchasePriceWon(chosenSale.priceWon);
        setPriceDefaultText(formatNumberWithCommas(chosenSale.priceWon));
        setPriceFieldVersion(v => v + 1);
        setPriceSourceLabel(
          `최근 실거래가 (${chosenSale.contractDate}, 전용 ${chosenSale.exclusiveAreaM2}㎡)`
        );
        setPriceModified(false);
      } else {
        setQuickBandScope(options.quickBand ?? null);
        setSelectedAreaGroupKey(null);
        setSelectedAreaM2(
          options.preferredAreaM2 ?? complex.sales.exclusiveAreasM2[0] ?? null
        );
        setSelectedSaleId(null);
        setPurchasePriceWon(0);
        setPriceDefaultText('');
        setPriceFieldVersion(v => v + 1);
        setPriceSourceLabel('최근 거래 없음 — 매수 희망가 직접 입력');
        setPriceModified(false);
      }
    },
    []
  );

  const loadSection = React.useCallback(
    async (section: ApartmentSectionKey) => {
      const complexId = activeComplexIdRef.current;
      const controller = detailAbortRef.current;
      if (!complexId || !controller) return;
      const requestSeq = detailSeqRef.current;
      const districtCode = getDistrictCode();
      const isCurrent = () =>
        detailSeqRef.current === requestSeq && !controller.signal.aborted;

      setSectionLoads(prev => ({
        ...prev,
        [section]: { loading: true, error: null },
      }));
      try {
        const { payload, cacheable } = await fetchApartmentSection(
          { districtCode, complexId, section },
          controller.signal
        );
        if (!isCurrent()) return;
        if (cacheable) {
          writeApartmentCache(
            sectionCacheKey(districtCode, complexId, section),
            payload
          );
        }
        setSelectedDetail(prev =>
          prev?.id === complexId ? mergeSectionPayload(prev, payload) : prev
        );
        setSectionLoads(prev => ({
          ...prev,
          [section]: { loading: false, error: null },
        }));

        if (payload.section !== 'sales') return;
        if (priceModifiedRef.current) {
          // 직접 입력한 가격과 면적은 조회 결과로 덮어쓰지 않는다.
          const { records, exclusiveAreasM2 } = payload.sales;
          setSelectedAreaGroupKey(
            prev =>
              prev ?? buildApartmentAreaGroups(records)[0]?.groupKey ?? null
          );
          setSelectedAreaM2(prev => prev ?? exclusiveAreasM2[0] ?? null);
          return;
        }
        applySalesToSelection(payload, entryOptionsRef.current);
      } catch (error) {
        if (!isCurrent()) return;
        setSectionLoads(prev => ({
          ...prev,
          [section]: { loading: false, error: getLiveDataErrorMessage(error) },
        }));
      }
    },
    [applySalesToSelection, getDistrictCode]
  );

  const loadDetailById = React.useCallback(
    async (complexId: string, options: LoadApartmentDetailOptions = {}) => {
      detailAbortRef.current?.abort();
      const controller = new AbortController();
      detailAbortRef.current = controller;
      const requestSeq = detailSeqRef.current + 1;
      detailSeqRef.current = requestSeq;
      activeComplexIdRef.current = complexId;
      directInputModeRef.current = false;

      setDirectInputMode(false);
      setDetailError(null);
      setStaleSaleNotice(false);

      setIsLoadingDetail(true);
      setSectionLoads({});
      setSelectedDetail(null);
      resetPriceAndSelectionState('');
      entryOptionsRef.current = options;

      try {
        const districtCode = getDistrictCode();
        const response = await fetchApartmentDetail(complexId, {
          districtCode,
          preferSampleData,
          signal: controller.signal,
        });
        if (
          detailSeqRef.current !== requestSeq ||
          activeComplexIdRef.current !== complexId ||
          directInputModeRef.current
        ) {
          return;
        }

        const complex = restoreCachedSections(
          response.complex,
          districtCode,
          options.expectedSaleId ?? null
        );
        setSelectedDetail(complex);

        applySalesToSelection(complex, options);
        if (complex.sales.status === 'deferred' && shouldAutoLoadSales()) {
          void loadSection('sales');
        }
      } catch (error) {
        if ((error as Error).name === 'AbortError') return;
        if (
          detailSeqRef.current === requestSeq &&
          activeComplexIdRef.current === complexId &&
          !directInputModeRef.current
        ) {
          setSelectedDetail(null);
          resetPriceAndSelectionState('');
          setDetailError('단지 상세 정보를 불러오지 못했습니다.');
        }
      } finally {
        if (
          detailSeqRef.current === requestSeq &&
          activeComplexIdRef.current === complexId
        ) {
          setIsLoadingDetail(false);
        }
      }
    },
    [
      applySalesToSelection,
      getDistrictCode,
      loadSection,
      preferSampleData,
      resetPriceAndSelectionState,
      shouldAutoLoadSales,
    ]
  );

  const clearSelection = React.useCallback(() => {
    detailAbortRef.current?.abort();
    detailSeqRef.current += 1;
    activeComplexIdRef.current = null;
    setSelectedComplexId(null);
    setSelectedDetail(null);
    setDetailError(null);
    setIsLoadingDetail(false);
    resetPriceAndSelectionState('');
  }, [resetPriceAndSelectionState]);

  const selectComplex = React.useCallback(
    (
      complexId: string,
      options: {
        expectedSaleId: string | null;
        quickBand: ApartmentQuickAreaBand | null;
      }
    ) => {
      const isSameComplexWithModifiedPrice =
        !directInputModeRef.current &&
        selectedComplexId === complexId &&
        selectedDetail?.id === complexId &&
        priceModified;
      const preservedAreaM2 = isSameComplexWithModifiedPrice
        ? selectedAreaM2
        : null;

      setSelectedComplexId(complexId);
      // 직접 고친 가격이 있으면 같은 단지를 다시 눌러도 화면을 그대로 둔다.
      if (isSameComplexWithModifiedPrice) {
        return { isSameComplexWithModifiedPrice, preservedAreaM2 };
      }
      void loadDetailById(complexId, {
        expectedSaleId: options.expectedSaleId,
        quickBand: options.quickBand,
      });

      return { isSameComplexWithModifiedPrice, preservedAreaM2 };
    },
    [
      loadDetailById,
      priceModified,
      selectedAreaM2,
      selectedComplexId,
      selectedDetail?.id,
    ]
  );

  const enterDirectInputMode = React.useCallback(() => {
    detailAbortRef.current?.abort();
    detailSeqRef.current += 1;
    activeComplexIdRef.current = null;
    directInputModeRef.current = true;
    setDirectInputMode(true);
    setSelectedComplexId(null);
    setSelectedDetail(null);
    setIsLoadingDetail(false);
    setDetailError(null);
    setStaleSaleNotice(false);
    resetPriceAndSelectionState('지역·면적·가격 직접 입력');
  }, [resetPriceAndSelectionState]);

  const exitDirectInputMode = React.useCallback(() => {
    directInputModeRef.current = false;
    setDirectInputMode(false);
    resetPriceAndSelectionState('');
  }, [resetPriceAndSelectionState]);

  const selectAreaGroup = React.useCallback(
    (groupKey: string) => {
      if (!selectedDetail) return;
      const groups = buildApartmentAreaGroups(selectedDetail.sales.records);
      const group = groups.find(g => g.groupKey === groupKey);
      if (!group) return;

      setQuickBandScope(null);
      setSelectedAreaGroupKey(group.groupKey);
      setShowAllTrades(false);

      const latestSale = group.latestDaySales[0] ?? group.records[0] ?? null;
      if (!latestSale) return;

      setSelectedAreaM2(latestSale.exclusiveAreaM2);
      if (priceModified) {
        return;
      }

      setSelectedSaleId(latestSale.id);
      setPurchasePriceWon(latestSale.priceWon);
      setPriceDefaultText(formatNumberWithCommas(latestSale.priceWon));
      setPriceFieldVersion(v => v + 1);
      setPriceSourceLabel(
        `최근 실거래가 (${latestSale.contractDate}, 전용 ${latestSale.exclusiveAreaM2}㎡)`
      );
      setPriceModified(false);
    },
    [priceModified, selectedDetail]
  );

  const selectAreaRaw = React.useCallback((areaM2: number) => {
    setQuickBandScope(null);
    setSelectedAreaM2(areaM2);
  }, []);

  const selectSalePrice = React.useCallback(
    (record: ApartmentSaleRecord) => {
      if (priceModified && selectedSaleId === record.id) {
        return;
      }
      if (selectedDetail) {
        const groups = buildApartmentAreaGroups(selectedDetail.sales.records);
        const matchedGroup = groups.find(g =>
          g.areasM2.includes(record.exclusiveAreaM2)
        );
        if (matchedGroup) {
          setSelectedAreaGroupKey(matchedGroup.groupKey);
        }
      }
      setSelectedAreaM2(record.exclusiveAreaM2);
      setSelectedSaleId(record.id);
      setPurchasePriceWon(record.priceWon);
      setPriceDefaultText(formatNumberWithCommas(record.priceWon));
      setPriceFieldVersion(v => v + 1);
      setPriceSourceLabel(
        `선택한 실거래 (${record.contractDate}, 전용 ${record.exclusiveAreaM2}㎡, ${record.floor}층)`
      );
      setPriceModified(false);
    },
    [priceModified, selectedDetail, selectedSaleId]
  );

  const toggleShowAllTrades = React.useCallback(() => {
    setShowAllTrades(prev => !prev);
  }, []);

  const updatePrice = React.useCallback(
    (next: {
      purchasePriceWon: number;
      priceDefaultText: string;
      priceSourceLabel: string;
      priceModified: boolean;
    }) => {
      setPurchasePriceWon(next.purchasePriceWon);
      setPriceDefaultText(next.priceDefaultText);
      setPriceSourceLabel(next.priceSourceLabel);
      setPriceModified(next.priceModified);
    },
    []
  );

  const restoreFromMountHistory = React.useCallback(
    (saved: ApartmentExploreHistoryState) => {
      setSelectedComplexId(saved.selectedComplexId);
      setSelectedAreaGroupKey(saved.selectedAreaGroupKey);
      setSelectedAreaM2(saved.selectedAreaM2);
      if (saved.selectedComplexId) {
        void loadDetailById(saved.selectedComplexId, {
          preferredAreaGroupKey: saved.selectedAreaGroupKey,
          preferredAreaM2: saved.selectedAreaM2,
          quickBand:
            saved.areaFilter === 'band-59' || saved.areaFilter === 'band-84'
              ? saved.areaFilter
              : null,
        });
      }
    },
    [loadDetailById]
  );

  const restoreFromPopState = React.useCallback(
    (restored: ApartmentExploreHistoryState | null) => {
      if (!restored) {
        detailAbortRef.current?.abort();
        detailSeqRef.current += 1;
        activeComplexIdRef.current = null;
        setSelectedComplexId(null);
        setSelectedDetail(null);
        setDetailError(null);
        setIsLoadingDetail(false);
        resetPriceAndSelectionState('');
        return;
      }

      setSelectedComplexId(restored.selectedComplexId);
      if (restored.mobileView === 'detail' && restored.selectedComplexId) {
        void loadDetailById(restored.selectedComplexId, {
          preferredAreaGroupKey: restored.selectedAreaGroupKey,
          preferredAreaM2: restored.selectedAreaM2,
        });
      }
    },
    [loadDetailById, resetPriceAndSelectionState]
  );

  const isDirectInputActive = React.useCallback(
    () => directInputModeRef.current,
    []
  );

  const getSelectedComplexId = React.useCallback(
    () => selectedComplexIdRef.current,
    []
  );

  return {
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
  };
}
