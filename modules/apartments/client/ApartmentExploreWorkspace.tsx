'use client';

import * as React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calculator,
  Edit3,
  Info,
  Search,
} from 'lucide-react';
import {
  listRegionOptions,
  resolveHousingRegion,
} from '@/modules/housing-region/public';
import { buildPreCalcNotices } from '@/modules/purchase-report/public';
import {
  calculateHomeBuyingFunds,
  type AcquisitionTaxReliefType,
} from '@/modules/tools/home-buying-funds-calculator/public';
import {
  calculateLoan,
  type RepaymentMethod,
} from '@/modules/tools/loan-calculator/public';
import { writeHandoff } from '@/shared/client/session-handoff';
import {
  formatCurrencyToKoreanUnits,
  formatNumberWithCommas,
  parseWonAmount,
} from '@/shared/domain/money-formatting';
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
import { Separator } from '@/shared/ui/separator';
import { StatusBadge } from '@/shared/ui/status-badge';
import { WonInput } from '@/shared/ui/won-input';
import type {
  ApartmentDetail,
  ApartmentSaleRecord,
  ApartmentSearchResponse,
} from '../domain/contract.ts';
import { formatAreaWithPyeong } from '../domain/search.ts';
import { ApartmentDetailView } from '../ui/ApartmentDetailView.tsx';
import { ApartmentSummaryCard } from '../ui/ApartmentSummaryCard.tsx';
import { fetchApartmentDetail, fetchApartmentSearch } from './api.ts';
import {
  readExploreHistoryState,
  writeExploreHistoryState,
} from './explore-history.ts';
import { PlaceholderApartmentMap } from './map-adapter.tsx';

export interface ApartmentExploreWorkspaceProps {
  initialSearch: ApartmentSearchResponse;
}

const REGION_OPTIONS = listRegionOptions();

function findSidoForDistrict(districtCode: string): string {
  const matched = REGION_OPTIONS.find(sido =>
    sido.districts.some(district => district.code === districtCode)
  );
  return matched?.code ?? REGION_OPTIONS[0]?.code ?? '11';
}

export function ApartmentExploreWorkspace({
  initialSearch,
}: ApartmentExploreWorkspaceProps) {
  const preferSampleData = initialSearch.mode === 'sample';
  const [searchResponse, setSearchResponse] =
    React.useState<ApartmentSearchResponse>(initialSearch);
  const [query, setQuery] = React.useState('');
  const [isSearching, setIsSearching] = React.useState(false);
  const [searchError, setSearchError] = React.useState<string | null>(null);

  const [selectedComplexId, setSelectedComplexId] = React.useState<
    string | null
  >(null);
  const [selectedDetail, setSelectedDetail] =
    React.useState<ApartmentDetail | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = React.useState(false);
  const [detailError, setDetailError] = React.useState<string | null>(null);

  const [directInputMode, setDirectInputMode] = React.useState(
    initialSearch.mode === 'unavailable'
  );
  const [mobileView, setMobileView] = React.useState<'map' | 'list' | 'detail'>(
    'list'
  );
  const [listOnlyFallback, setListOnlyFallback] = React.useState(false);

  // 가격·면적·지역 입력 상태
  const [manualRegionCode, setManualRegionCode] = React.useState(
    () =>
      initialSearch.complexes[0]?.districtCode ??
      (initialSearch.mode === 'sample' ? '28185' : '11500')
  );
  const [selectedAreaM2, setSelectedAreaM2] = React.useState<number>(84);
  const [selectedSaleId, setSelectedSaleId] = React.useState<string | null>(
    null
  );
  const [purchasePriceWon, setPurchasePriceWon] =
    React.useState<number>(600_000_000);
  const [priceFieldVersion, setPriceFieldVersion] = React.useState(0);
  const [priceDefaultText, setPriceDefaultText] = React.useState<string>(
    formatNumberWithCommas(600_000_000)
  );
  const [priceSourceLabel, setPriceSourceLabel] =
    React.useState<string>('직접 입력 예시');
  const [priceModified, setPriceModified] = React.useState<boolean>(false);

  // 간편 계산하기 상태
  const [ownedHouseCount, setOwnedHouseCount] = React.useState<number>(0);
  const [reliefType, setReliefType] =
    React.useState<AcquisitionTaxReliefType>('none');
  const [desiredLoanWon, setDesiredLoanWon] =
    React.useState<number>(400_000_000);
  const [annualRateText, setAnnualRateText] = React.useState<string>('4.0');
  const [termYears, setTermYears] = React.useState<number>(30);
  const [repaymentMethod, setRepaymentMethod] =
    React.useState<RepaymentMethod>('equal-payment');

  const searchAbortRef = React.useRef<AbortController | null>(null);
  const searchSeqRef = React.useRef(0);
  const detailAbortRef = React.useRef<AbortController | null>(null);
  const detailSeqRef = React.useRef(0);
  const cardRefs = React.useRef<Record<string, HTMLButtonElement | null>>({});
  const lastFocusedComplexIdRef = React.useRef<string | null>(null);

  const loadDetailById = React.useCallback(
    async (
      complexId: string,
      options: { preserveManualPrice?: boolean; restorePriceWon?: number } = {}
    ) => {
      detailAbortRef.current?.abort();
      const controller = new AbortController();
      detailAbortRef.current = controller;
      const requestSeq = detailSeqRef.current + 1;
      detailSeqRef.current = requestSeq;

      setIsLoadingDetail(true);
      setDetailError(null);
      if (
        !options.preserveManualPrice &&
        options.restorePriceWon === undefined
      ) {
        setSelectedDetail(null);
      }

      try {
        const response = await fetchApartmentDetail(complexId, {
          preferSampleData,
          signal: controller.signal,
        });
        if (detailSeqRef.current !== requestSeq) {
          return;
        }

        const complex = response.complex;
        setSelectedDetail(complex);
        setDirectInputMode(false);
        setManualRegionCode(complex.districtCode);

        const defaultArea = complex.sales.exclusiveAreasM2[0] ?? 84;
        const latestRecord = complex.sales.records[0] ?? null;

        if (options.restorePriceWon !== undefined) {
          setSelectedAreaM2(prev =>
            complex.sales.exclusiveAreasM2.includes(prev) ? prev : defaultArea
          );
          setPurchasePriceWon(options.restorePriceWon);
          setPriceDefaultText(
            options.restorePriceWon > 0
              ? formatNumberWithCommas(options.restorePriceWon)
              : ''
          );
          setPriceFieldVersion(v => v + 1);
        } else if (!options.preserveManualPrice) {
          if (latestRecord) {
            setSelectedAreaM2(latestRecord.exclusiveAreaM2);
            setSelectedSaleId(latestRecord.id);
            setPurchasePriceWon(latestRecord.priceWon);
            setPriceDefaultText(formatNumberWithCommas(latestRecord.priceWon));
            setPriceFieldVersion(v => v + 1);
            setPriceSourceLabel(
              `최근 실거래가 (${latestRecord.contractDate}, 전용 ${latestRecord.exclusiveAreaM2}㎡)`
            );
            setPriceModified(false);
          } else {
            setSelectedAreaM2(defaultArea);
            setSelectedSaleId(null);
            setPurchasePriceWon(0);
            setPriceDefaultText('');
            setPriceFieldVersion(v => v + 1);
            setPriceSourceLabel('최근 거래 없음 — 매수 희망가 직접 입력');
            setPriceModified(false);
          }
        }
      } catch (error) {
        if ((error as Error).name === 'AbortError') return;
        if (detailSeqRef.current === requestSeq) {
          setDetailError('단지 상세 정보를 불러오지 못했습니다.');
        }
      } finally {
        if (detailSeqRef.current === requestSeq) {
          setIsLoadingDetail(false);
        }
      }
    },
    [preferSampleData]
  );

  const runSearch = React.useCallback(
    async (nextQuery: string) => {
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
            ...(preferSampleData ? { preferSampleData: true } : {}),
          },
          controller.signal
        );
        if (searchSeqRef.current !== requestSeq) {
          return;
        }
        setSearchResponse(response);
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

  // 마운트 시 history.state 복원 및 브라우저 뒤로 가기(popstate) 처리
  React.useEffect(() => {
    const saved = readExploreHistoryState();
    if (saved) {
      setQuery(saved.query);
      setSelectedComplexId(saved.selectedComplexId);
      if (saved.selectedAreaM2 !== null) {
        setSelectedAreaM2(saved.selectedAreaM2);
      }
      setPurchasePriceWon(saved.customPriceWon);
      setPriceDefaultText(
        saved.customPriceWon > 0
          ? formatNumberWithCommas(saved.customPriceWon)
          : ''
      );
      setPriceFieldVersion(v => v + 1);
      setPriceSourceLabel(saved.priceSourceLabel);
      setPriceModified(saved.priceModified);
      setMobileView(saved.mobileView);

      if (saved.query.trim()) {
        void runSearch(saved.query);
      }
      if (saved.selectedComplexId) {
        void loadDetailById(saved.selectedComplexId, {
          preserveManualPrice: true,
          restorePriceWon: saved.customPriceWon,
        });
      }
    }

    const handlePopState = () => {
      const restored = readExploreHistoryState();
      if (!restored) {
        setMobileView('list');
        return;
      }

      setQuery(restored.query);
      setMobileView(restored.mobileView);
      setSelectedComplexId(restored.selectedComplexId);

      if (restored.mobileView !== 'detail' && lastFocusedComplexIdRef.current) {
        const targetId = lastFocusedComplexIdRef.current;
        requestAnimationFrame(() => {
          cardRefs.current[targetId]?.focus();
        });
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      searchAbortRef.current?.abort();
      detailAbortRef.current?.abort();
    };
  }, [loadDetailById, runSearch]);

  // 현재 비금융 탐색 상태를 history.state(URL 미노출)에 동기화
  React.useEffect(() => {
    writeExploreHistoryState(
      {
        query,
        selectedComplexId,
        selectedAreaM2,
        customPriceWon: purchasePriceWon,
        priceSourceLabel,
        priceModified,
        mobileView,
      },
      'replace'
    );
  }, [
    query,
    selectedComplexId,
    selectedAreaM2,
    purchasePriceWon,
    priceSourceLabel,
    priceModified,
    mobileView,
  ]);

  const handleSelectComplex = (complexId: string) => {
    const isSameComplexWithModifiedPrice =
      selectedComplexId === complexId && priceModified;
    lastFocusedComplexIdRef.current = complexId;
    setSelectedComplexId(complexId);

    // 모바일에서 목록→상세 전환 시 history 스택을 추가해 뒤로 가기로 목록 복원
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      writeExploreHistoryState(
        {
          query,
          selectedComplexId: complexId,
          selectedAreaM2,
          customPriceWon: purchasePriceWon,
          priceSourceLabel,
          priceModified,
          mobileView: 'detail',
        },
        'push'
      );
      setMobileView('detail');
    }

    void loadDetailById(complexId, {
      preserveManualPrice: isSameComplexWithModifiedPrice,
    });
  };

  const handleSelectArea = (areaM2: number) => {
    setSelectedAreaM2(areaM2);
    if (!selectedDetail || priceModified) return;

    const matchingSale = selectedDetail.sales.records.find(
      record => record.exclusiveAreaM2 === areaM2
    );
    if (matchingSale) {
      setSelectedSaleId(matchingSale.id);
      setPurchasePriceWon(matchingSale.priceWon);
      setPriceDefaultText(formatNumberWithCommas(matchingSale.priceWon));
      setPriceFieldVersion(v => v + 1);
      setPriceSourceLabel(
        `최근 실거래가 (${matchingSale.contractDate}, 전용 ${matchingSale.exclusiveAreaM2}㎡)`
      );
      setPriceModified(false);
    }
  };

  const handleSelectSalePrice = (record: ApartmentSaleRecord) => {
    // 사용자가 가격을 직접 수정한 상태에서는 동일 거래 재클릭으로 덮어쓰지 않고 다른 거래를 선택할 때만 갱신한다.
    if (priceModified && selectedSaleId === record.id) {
      return;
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
  };

  const handlePriceInputChange = (rawValue: string) => {
    const parsed = parseWonAmount(rawValue);
    if (parsed !== null) {
      setPurchasePriceWon(parsed);
      setPriceModified(true);
      if (!priceSourceLabel.startsWith('직접 수정함')) {
        setPriceSourceLabel(
          selectedDetail
            ? `직접 수정함 (기준: ${priceSourceLabel})`
            : '직접 입력한 매수 희망가'
        );
      }
    } else if (rawValue.trim() === '') {
      setPurchasePriceWon(0);
    }
  };

  const handleLoanInputChange = (rawValue: string) => {
    const parsed = parseWonAmount(rawValue);
    if (parsed !== null) {
      setDesiredLoanWon(parsed);
    } else if (rawValue.trim() === '') {
      setDesiredLoanWon(0);
    }
  };

  const activeRegionCode =
    !directInputMode && selectedDetail
      ? selectedDetail.districtCode
      : manualRegionCode;
  const activeRegion = resolveHousingRegion(activeRegionCode);
  const activeSidoCode = findSidoForDistrict(activeRegionCode);
  const activeSidoOption = REGION_OPTIONS.find(
    item => item.code === activeSidoCode
  );
  const parsedRate = Math.max(0, Number.parseFloat(annualRateText) || 0);

  const managementFeeSource =
    !directInputMode && selectedDetail
      ? selectedDetail.managementFee.status === 'fresh' &&
        selectedDetail.managementFee.canAutoConvert
        ? 'complex-reference'
        : 'none'
      : 'none';

  const preCalcNotices = buildPreCalcNotices({
    collateralConfirmed: false,
    loanRateConfirmed: false,
    canJudgeMortgageLimit: true,
    expectedInflowWon: 0,
    inflowTiming: 'before-balance',
    managementFeeSource,
    moveInCostsEstimated: true,
  });

  const quickFundsResult =
    purchasePriceWon > 0
      ? calculateHomeBuyingFunds({
          purchaseType: 'resale',
          salePrice: purchasePriceWon,
          loanAmount: desiredLoanWon,
          currentCash: 0,
          downPaymentRatio: 10,
          hasDefenseFund: false,
          hasDownPaymentPaid: false,
          isAdjustedArea: activeRegion?.isTaxAdjusted ?? false,
          houseCount: ownedHouseCount,
          isOver85m2: selectedAreaM2 > 85,
          isFirstTime: reliefType === 'first-time',
          acquisitionTaxReliefType: reliefType,
          isTempTwoHouse: false,
          standardPrice: Math.round(purchasePriceWon * 0.7),
          ...(activeRegion ? { regionCode: activeRegionCode } : {}),
          regionalType: activeRegion?.defenseFundZone ?? 'overconcentration',
          brokerageFeePreset: 'auto',
          lawyerFeePreset: 'auto',
          cleaningFeePreset: 'none',
          movingFeePreset: 'small',
          interiorFeePreset: 'none',
          manualManagementDeposit: 0,
          contingencyRatio: 5,
        })
      : null;

  const quickAcquisitionCosts = quickFundsResult
    ? quickFundsResult.breakdown
        .filter(item => item.id !== 'down-payment' && item.id !== 'balance')
        .reduce((sum, item) => sum + item.amount, 0)
    : 0;

  const quickLoanResult =
    desiredLoanWon > 0
      ? calculateLoan(
          desiredLoanWon,
          parsedRate,
          Math.max(12, termYears * 12),
          repaymentMethod,
          false
        )
      : null;

  const handleGoToPersonalReport = () => {
    const complexName =
      !directInputMode && selectedDetail
        ? selectedDetail.phaseLabel
          ? `${selectedDetail.name} (${selectedDetail.phaseLabel})`
          : selectedDetail.name
        : undefined;
    const address =
      !directInputMode && selectedDetail
        ? selectedDetail.roadAddress
        : undefined;

    writeHandoff('zento:apartment-report-handoff:v1', {
      ...(complexName ? { complexName } : {}),
      ...(address ? { address } : {}),
      regionCode: activeRegionCode,
      exclusiveAreaM2: selectedAreaM2,
      purchasePriceWon: Math.max(0, purchasePriceWon),
      priceSourceLabel,
      priceModified,
      isSampleData:
        !directInputMode && selectedDetail
          ? selectedDetail.isSampleData
          : searchResponse.mode === 'sample',
      ...(!directInputMode &&
      selectedDetail?.managementFee.monthlyEstimatePerHouseholdWon !== null &&
      selectedDetail?.managementFee.monthlyEstimatePerHouseholdWon !==
        undefined &&
      selectedDetail.managementFee.canAutoConvert
        ? {
            estimatedMonthlyManagementFeeWon:
              selectedDetail.managementFee.monthlyEstimatePerHouseholdWon,
          }
        : {}),
      ...(!directInputMode && selectedDetail?.managementFee.referenceMonth
        ? {
            managementFeeReferenceMonth:
              selectedDetail.managementFee.referenceMonth,
          }
        : {}),
      ...(!directInputMode && selectedDetail
        ? { managementFeeStatus: selectedDetail.managementFee.status }
        : {}),
      ownedHouseCount,
      isFirstTime: reliefType === 'first-time',
      desiredLoanWon: Math.max(0, desiredLoanWon),
      annualRate: parsedRate,
      termMonths: Math.max(12, termYears * 12),
      repaymentMethod,
    });

    // 광고·GA·지도 SDK가 없는 독립 루트 레이아웃으로 전체 문서 이동
    window.location.assign('/home-buying/apartments/report');
  };

  const showMobileDetail = mobileView === 'detail' && selectedDetail !== null;

  return (
    <div className="mx-auto max-w-[82rem] space-y-5 px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              아파트 찾아 자금 계산하기
            </h1>
            {searchResponse.mode === 'collected' ? (
              <Badge variant="cream">시범 실데이터 · 마곡나루역 주변</Badge>
            ) : searchResponse.mode === 'sample' ? (
              <Badge variant="cream">가상 시범 데이터 (A01 검증용)</Badge>
            ) : (
              <Badge variant="outline">시범 자료 준비 중</Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            {searchResponse.mode === 'collected'
              ? '서울 강서구 마곡나루역 주변(마곡동·방화동·가양동·공항동) K-apt 공공단지 자료를 기준으로 매수 자금을 바로 계산합니다. 검색어와 단지 ID는 주소창·외부로 전송되지 않아요.'
              : searchResponse.mode === 'sample'
                ? '지원 시범 지역(인천 연수구·서구 일부)의 가상 단지·실거래 자료로 흐름을 확인합니다. 검색어와 단지 ID는 주소창·외부로 전송되지 않아요.'
                : '실제 공공데이터 수집 연결 전에는 지역·면적·가격을 직접 입력해 자금 계산과 개인 리포트를 이용할 수 있습니다.'}
          </p>
        </div>

        <Button
          type="button"
          variant={directInputMode ? 'secondary' : 'outline'}
          size="sm"
          onClick={() => {
            setDirectInputMode(prev => !prev);
            setPriceSourceLabel('지역·면적·가격 직접 입력');
            setPriceModified(true);
            setMobileView('detail');
          }}
        >
          <Edit3 aria-hidden="true" className="size-4" />
          {directInputMode
            ? '단지 검색으로 돌아가기'
            : '지역·면적·가격 직접 입력'}
        </Button>
      </div>

      {searchResponse.mode === 'collected' ? (
        <div
          role="note"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-beige-deep bg-cream-soft px-4 py-2.5 text-xs text-foreground"
        >
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Info aria-hidden="true" className="size-4 shrink-0 text-primary" />
            단지 정보·주변시설과 최근 12개월 매매 실거래가는{' '}
            {searchResponse.sourceLabel} 기준이며, 관리비 참고 누락 단지나 거래
            공백 단지는 리포트에서 고지서·희망 매수가를 직접 입력해 계산할 수
            있습니다.
          </span>
          <span className="text-muted-foreground">
            기준일 {searchResponse.asOfDate}
          </span>
        </div>
      ) : searchResponse.mode === 'sample' ? (
        <div
          role="note"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-beige-deep bg-cream-soft px-4 py-2.5 text-xs text-foreground"
        >
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Info aria-hidden="true" className="size-4 shrink-0 text-primary" />
            화면의 단지·실거래·관리비는 A01 검증용 가상 데이터이며, 아래 계산
            결과만 입력 조건에 따른 실시간 산출값입니다.
          </span>
          <span className="text-muted-foreground">
            기준일 {searchResponse.asOfDate}
          </span>
        </div>
      ) : null}

      {/* 검색 폼 (URL 쿼리 없이 POST 내부 조회) */}
      <form
        onSubmit={event => {
          event.preventDefault();
          setDirectInputMode(false);
          if (mobileView === 'detail') {
            setMobileView('list');
          }
          void runSearch(query);
        }}
        className="flex flex-col gap-2 sm:flex-row"
        role="search"
        aria-label="아파트 단지 검색"
      >
        <div className="relative flex-1">
          <Label htmlFor="apartment-search-input" className="sr-only">
            단지명, 법정동, 도로명, 지번 검색
          </Label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="apartment-search-input"
            type="search"
            value={query}
            onChange={event => {
              const nextValue = event.target.value;
              setQuery(nextValue);
              void runSearch(nextValue);
            }}
            placeholder={
              searchResponse.mode === 'sample'
                ? '단지명·초성(예: ㅅㅌㄹㅍㅋ)·법정동·도로명 검색'
                : '단지명·초성(예: ㅁㄱㅇㅂㄹ)·법정동·도로명 검색'
            }
            className="pl-10"
          />
        </div>
        <Button type="submit" disabled={isSearching}>
          {isSearching ? '검색 중…' : '단지 찾기'}
        </Button>
      </form>

      {/* 모바일 뷰 전환바 */}
      {!directInputMode && !showMobileDetail ? (
        <div
          className="flex items-center gap-2 lg:hidden"
          role="tablist"
          aria-label="모바일 탐색 보기 전환"
        >
          <Button
            type="button"
            size="sm"
            variant={mobileView === 'list' ? 'default' : 'outline'}
            className="flex-1"
            onClick={() => setMobileView('list')}
          >
            목록 ({searchResponse.totalCount})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={mobileView === 'map' ? 'default' : 'outline'}
            className="flex-1"
            onClick={() => setMobileView('map')}
          >
            지도 보기
          </Button>
        </div>
      ) : null}

      {searchError ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {searchError}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* 좌측: 검색 결과 목록 */}
        <section
          aria-label="검색 결과 목록"
          className={
            directInputMode || showMobileDetail || mobileView === 'map'
              ? 'hidden lg:col-span-5 lg:block'
              : 'space-y-3 lg:col-span-5'
          }
        >
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>검색 결과 {searchResponse.totalCount}곳</span>
            <span>동명 단지는 도로명·법정동으로 구분</span>
          </div>

          {searchResponse.mode === 'unavailable' ? (
            <Card className="bg-surface">
              <CardHeader>
                <CardTitle className="text-base">
                  시범 단지 자료를 준비하고 있습니다
                </CardTitle>
                <CardDescription>
                  운영 환경에서는 가상 단지를 노출하지 않아요. 오른쪽 직접
                  입력에서 지역과 매수 희망가를 입력해 바로 계산할 수 있습니다.
                </CardDescription>
              </CardHeader>
            </Card>
          ) : searchResponse.complexes.length === 0 ? (
            <Card className="bg-surface">
              <CardHeader>
                <CardTitle className="text-base">
                  일치하는 단지를 찾지 못했어요
                </CardTitle>
                <CardDescription>
                  {searchResponse.mode === 'collected'
                    ? '현재 시범 데이터에는 서울 강서구 마곡나루역 주변(마곡동·방화동·가양동·공항동) 단지가 포함되어 있습니다. 지원하지 않는 지역이나 미등록 단지는 직접 입력으로 계산할 수 있어요.'
                    : '현재 시범 데이터에는 인천 연수구(송도동·옥련동·동춘동)와 서구(청라동) 표본만 포함되어 있습니다. 지원하지 않는 지역이나 미등록 단지는 직접 입력으로 계산할 수 있어요.'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setDirectInputMode(true);
                    setPriceSourceLabel('지역·면적·가격 직접 입력');
                    setPriceModified(true);
                  }}
                >
                  지역·면적·가격 직접 입력하기
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2.5">
              {searchResponse.complexes.map(complex => (
                <ApartmentSummaryCard
                  key={complex.id}
                  complex={complex}
                  selected={selectedComplexId === complex.id}
                  onSelect={handleSelectComplex}
                  buttonRef={el => {
                    cardRefs.current[complex.id] = el;
                  }}
                />
              ))}
            </div>
          )}
        </section>

        {/* 우측: 지도 + 상세 정보 + 가격/간편 계산 */}
        <div
          className={
            !directInputMode && mobileView === 'list'
              ? 'hidden space-y-5 lg:col-span-7 lg:block'
              : 'space-y-5 lg:col-span-7'
          }
        >
          {showMobileDetail ? (
            <div className="lg:hidden">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setMobileView('list');
                  if (lastFocusedComplexIdRef.current) {
                    const targetId = lastFocusedComplexIdRef.current;
                    requestAnimationFrame(() => {
                      cardRefs.current[targetId]?.focus();
                    });
                  }
                }}
              >
                <ArrowLeft aria-hidden="true" className="size-4" />
                검색 목록으로
              </Button>
            </div>
          ) : null}

          {!directInputMode &&
          (mobileView === 'map' || mobileView === 'detail' || true) ? (
            <div className={mobileView === 'map' ? 'block' : 'hidden lg:block'}>
              <PlaceholderApartmentMap
                complexes={searchResponse.complexes}
                selectedComplexId={selectedComplexId}
                listOnlyFallback={listOnlyFallback}
                onToggleListOnlyFallback={() =>
                  setListOnlyFallback(prev => !prev)
                }
                onSelectComplex={handleSelectComplex}
              />
            </div>
          ) : null}

          {detailError ? (
            <p role="alert" className="text-sm font-medium text-destructive">
              {detailError}
            </p>
          ) : null}

          {isLoadingDetail ? (
            <Card>
              <CardContent className="py-8 text-center text-sm text-muted-foreground">
                단지 상세 정보를 불러오고 있습니다…
              </CardContent>
            </Card>
          ) : !directInputMode && selectedDetail ? (
            <ApartmentDetailView
              complex={selectedDetail}
              selectedAreaM2={selectedAreaM2}
              selectedSaleId={selectedSaleId}
              onSelectArea={handleSelectArea}
              onSelectSalePrice={handleSelectSalePrice}
            />
          ) : !directInputMode ? (
            <Card className="bg-surface">
              <CardHeader>
                <CardTitle className="text-base">
                  목록이나 지도에서 단지를 선택해 주세요
                </CardTitle>
                <CardDescription>
                  단지를 선택하면 전용면적별 실거래가, 관리비 참고, 주변시설을
                  확인하고 바로 매수 자금을 계산할 수 있습니다.
                </CardDescription>
              </CardHeader>
            </Card>
          ) : null}

          {/* 매수 희망 가격 입력 & 간편 계산 패널 */}
          <Card className="border-beige-deep bg-cream-soft/45">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Calculator
                    aria-hidden="true"
                    className="size-5 text-primary"
                  />
                  매수 희망가 및 간편 계산
                </CardTitle>
                <StatusBadge tone={priceModified ? 'warning' : 'neutral'}>
                  {priceSourceLabel}
                </StatusBadge>
              </div>
              <CardDescription>
                매수 희망 가격은 실거래가(참고용)·은행 담보평가액·시가표준액과
                다른 값입니다. 필요에 따라 직접 고쳐 보세요.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {directInputMode || !selectedDetail ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="direct-sido">시·도</Label>
                    <select
                      id="direct-sido"
                      value={activeSidoCode}
                      onChange={event => {
                        const nextSido = REGION_OPTIONS.find(
                          item => item.code === event.target.value
                        );
                        if (nextSido?.districts[0]) {
                          setManualRegionCode(nextSido.districts[0].code);
                        }
                      }}
                      className="flex h-11 w-full rounded-md border border-input bg-canvas px-3 text-sm"
                    >
                      {REGION_OPTIONS.map(sido => (
                        <option key={sido.code} value={sido.code}>
                          {sido.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="direct-district">시·군·구</Label>
                    <select
                      id="direct-district"
                      value={activeRegionCode}
                      onChange={event =>
                        setManualRegionCode(event.target.value)
                      }
                      className="flex h-11 w-full rounded-md border border-input bg-canvas px-3 text-sm"
                    >
                      {(activeSidoOption?.districts ?? []).map(district => (
                        <option key={district.code} value={district.code}>
                          {district.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="explore-area-m2">전용면적 (㎡)</Label>
                  <Input
                    id="explore-area-m2"
                    type="number"
                    min={10}
                    max={300}
                    step="0.1"
                    value={selectedAreaM2}
                    onChange={event => {
                      const val = Number.parseFloat(event.target.value);
                      if (Number.isFinite(val) && val > 0) {
                        setSelectedAreaM2(val);
                      }
                    }}
                  />
                  <p className="text-xs text-muted-foreground">
                    {formatAreaWithPyeong(selectedAreaM2)} · 85㎡ 초과 여부에
                    따라 세율이 달라집니다.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="explore-purchase-price">
                    매수 희망 가격 (원)
                  </Label>
                  <WonInput
                    key={`explore-price-${priceFieldVersion}`}
                    id="explore-purchase-price"
                    defaultValue={priceDefaultText}
                    onInput={event =>
                      handlePriceInputChange(event.currentTarget.value)
                    }
                    placeholder="예: 600,000,000"
                  />
                  <p className="text-xs text-muted-foreground">
                    {purchasePriceWon > 0
                      ? formatCurrencyToKoreanUnits(purchasePriceWon)
                      : '매수 희망 가격을 입력해 주세요'}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="explore-house-count">현재 보유 주택 수</Label>
                  <select
                    id="explore-house-count"
                    value={ownedHouseCount}
                    onChange={event =>
                      setOwnedHouseCount(Number(event.target.value))
                    }
                    className="flex h-11 w-full rounded-md border border-input bg-canvas px-3 text-sm"
                  >
                    <option value={0}>무주택 (0채)</option>
                    <option value={1}>1주택 보유</option>
                    <option value={2}>2주택 이상</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="explore-tax-relief">취득세 감면</Label>
                  <select
                    id="explore-tax-relief"
                    value={reliefType}
                    onChange={event =>
                      setReliefType(
                        event.target.value as AcquisitionTaxReliefType
                      )
                    }
                    className="flex h-11 w-full rounded-md border border-input bg-canvas px-3 text-sm"
                  >
                    <option value="none">감면 없음</option>
                    <option value="first-time">생애최초 (최대 200만 원)</option>
                    <option value="newborn">출산가구 (최대 500만 원)</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="explore-loan-amount">
                    희망 대출 원금 (원)
                  </Label>
                  <WonInput
                    id="explore-loan-amount"
                    defaultValue={formatNumberWithCommas(400_000_000)}
                    onInput={event =>
                      handleLoanInputChange(event.currentTarget.value)
                    }
                    placeholder="예: 400,000,000"
                  />
                  <p className="text-xs text-muted-foreground">
                    {desiredLoanWon > 0
                      ? formatCurrencyToKoreanUnits(desiredLoanWon)
                      : '대출 없음'}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="explore-loan-rate">예상 연 금리 (%)</Label>
                  <Input
                    id="explore-loan-rate"
                    type="number"
                    min={0}
                    max={20}
                    step="0.1"
                    value={annualRateText}
                    onChange={event => setAnnualRateText(event.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="explore-loan-term">기간·상환 방식</Label>
                  <div className="flex gap-2">
                    <select
                      aria-label="대출 기간"
                      value={termYears}
                      onChange={event =>
                        setTermYears(Number(event.target.value))
                      }
                      className="flex h-11 w-24 rounded-md border border-input bg-canvas px-2 text-sm"
                    >
                      <option value={20}>20년</option>
                      <option value={30}>30년</option>
                      <option value={40}>40년</option>
                    </select>
                    <select
                      aria-label="상환 방식"
                      value={repaymentMethod}
                      onChange={event =>
                        setRepaymentMethod(
                          event.target.value as RepaymentMethod
                        )
                      }
                      className="flex h-11 flex-1 rounded-md border border-input bg-canvas px-2 text-sm"
                    >
                      <option value="equal-payment">원리금균등</option>
                      <option value="equal-principal">원금균등</option>
                      <option value="lump-sum">만기일시</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* 계산 전 외부 변수 사전 안내 */}
              <div
                aria-label="계산 전 확인 안내"
                className="space-y-2 rounded-lg border border-hairline-soft bg-canvas p-3.5 text-xs"
              >
                <p className="flex items-center gap-1.5 font-semibold text-foreground">
                  <AlertTriangle
                    aria-hidden="true"
                    className="size-4 text-primary"
                  />
                  계산 결과를 보기 전에 꼭 확인해 주세요
                </p>
                <ul className="list-disc space-y-1 pl-4 text-muted-foreground">
                  {preCalcNotices.map(notice => (
                    <li key={notice.id}>
                      <span className="font-medium text-foreground">
                        {notice.title}:
                      </span>{' '}
                      {notice.message}
                    </li>
                  ))}
                </ul>
              </div>

              <Separator />

              {/* 간편 계산 실시간 결과 */}
              {quickFundsResult ? (
                <div className="space-y-3 rounded-lg border border-hairline-soft bg-canvas p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-foreground">
                      간편 계산 요약
                    </p>
                    <Badge variant="dark" className="text-[11px]">
                      입력 조건 기준 실시간 계산
                    </Badge>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-md bg-surface p-3">
                      <p className="text-xs text-muted-foreground">
                        취득·중개·등기 등 부대비용
                      </p>
                      <p className="mt-1 text-base font-bold text-foreground">
                        {formatCurrencyToKoreanUnits(quickAcquisitionCosts)}
                      </p>
                    </div>
                    <div className="rounded-md bg-surface p-3">
                      <p className="text-xs text-muted-foreground">
                        대출 제외 필요 자기자본
                      </p>
                      <p className="mt-1 text-base font-bold text-foreground">
                        {formatCurrencyToKoreanUnits(
                          quickFundsResult.minRequiredCash
                        )}
                      </p>
                    </div>
                    <div className="rounded-md bg-surface p-3">
                      <p className="text-xs text-muted-foreground">
                        첫 달 예상 원리금
                      </p>
                      <p className="mt-1 text-base font-bold text-foreground">
                        {quickLoanResult
                          ? formatCurrencyToKoreanUnits(
                              quickLoanResult.monthlyPayment
                            )
                          : '0원 (대출 없음)'}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  매수 희망 가격을 입력하면 부대비용과 필요 자기자본이 바로
                  계산됩니다.
                </p>
              )}

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-muted-foreground">
                  입력한 단지·가격·대출 조건을 그대로 이어받아 개인 맞춤
                  리포트로 이동합니다.
                </p>
                <Button
                  type="button"
                  size="lg"
                  disabled={purchasePriceWon <= 0}
                  onClick={handleGoToPersonalReport}
                >
                  내 자금으로 분석하기
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
