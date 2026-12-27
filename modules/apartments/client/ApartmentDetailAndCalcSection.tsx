'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import { getKstIsoDate } from '@/modules/tools/mortgage-limit-calculator/public';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader } from '@/shared/ui/card';
import {
  buildApartmentAreaGroups,
  matchesAreaFilter,
  type ApartmentBudget,
  type ApartmentDataMode,
  type ApartmentDetail,
  type ApartmentQuickAreaBand,
  type ApartmentSaleRecord,
  type ApartmentSectionKey,
} from '../public.ts';
import {
  ApartmentCalculationBar,
  ApartmentCalculationPanel,
  ApartmentDetailView,
} from '../ui.ts';
import {
  parseApartmentPriceInput,
  useApartmentQuickCalc,
} from './use-apartment-quick-calc.ts';
import type { SectionLoadStates } from './use-apartment-detail.ts';
import { ApartmentAddress } from './ApartmentAddress.tsx';
import { useVirtualKeyboardHidden } from './use-virtual-keyboard-hidden.ts';

const DynamicApartmentPriceChart = dynamic(
  () => import('./ApartmentPriceChart.tsx'),
  {
    ssr: false,
    loading: () => (
      <div
        aria-hidden="true"
        className="h-44 animate-pulse rounded-lg border border-hairline-soft bg-surface motion-reduce:animate-none"
      />
    ),
  }
);

export interface ApartmentDetailAndCalcSectionProps {
  searchMode: ApartmentDataMode;
  searchSourceLabel: string;
  searchAsOfDate: string;
  directInputMode: boolean;
  selectedComplexId: string | null;
  selectedDetail: ApartmentDetail | null;
  isLoadingDetail: boolean;
  detailError: string | null;
  sectionLoads: SectionLoadStates;
  staleSaleNotice: boolean;
  mobileView: 'map' | 'list' | 'detail';
  selectedAreaGroupKey: string | null;
  quickBandScope: ApartmentQuickAreaBand | null;
  selectedAreaM2: number | null;
  selectedSaleId: string | null;
  showAllTrades: boolean;
  purchasePriceWon: number;
  priceFieldVersion: number;
  priceDefaultText: string;
  priceSourceLabel: string;
  priceModified: boolean;
  manualRegionCode: string;
  budget: ApartmentBudget | null;
  hasViewedPreCalcNotice: boolean;
  mapSlot?: React.ReactNode;
  onRetryDetail: () => void;
  onLoadSection: (section: ApartmentSectionKey) => void;
  onEnterDirectInput: () => void;
  onSelectAreaGroup: (groupKey: string) => void;
  onSelectAreaRaw: (areaM2: number) => void;
  onSelectSalePrice: (record: ApartmentSaleRecord) => void;
  onToggleShowAllTrades: () => void;
  onChangeAreaM2: (areaM2: number | null) => void;
  onChangePrice: (next: {
    purchasePriceWon: number;
    priceDefaultText: string;
    priceSourceLabel: string;
    priceModified: boolean;
  }) => void;
  onChangeManualRegionCode: (regionCode: string) => void;
  onSetHasViewedPreCalcNotice: (viewed: boolean) => void;
}

export default function ApartmentDetailAndCalcSection({
  searchMode,
  searchSourceLabel,
  searchAsOfDate,
  directInputMode,
  selectedComplexId,
  selectedDetail,
  isLoadingDetail,
  detailError,
  sectionLoads,
  staleSaleNotice,
  mobileView,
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
  manualRegionCode,
  budget,
  hasViewedPreCalcNotice,
  mapSlot,
  onRetryDetail,
  onLoadSection,
  onEnterDirectInput,
  onSelectAreaGroup,
  onSelectAreaRaw,
  onSelectSalePrice,
  onToggleShowAllTrades,
  onChangeAreaM2,
  onChangePrice,
  onChangeManualRegionCode,
  onSetHasViewedPreCalcNotice,
}: ApartmentDetailAndCalcSectionProps) {
  const {
    regionOptions,
    ownedHouseCount,
    setOwnedHouseCount,
    reliefType,
    setReliefType,
    defaultLoanWon,
    loanSource,
    desiredLoanWon,
    annualRateText,
    setAnnualRateText,
    termYears,
    setTermYears,
    repaymentMethod,
    setRepaymentMethod,
    conditionsExpanded,
    setConditionsExpanded,
    handleLoanInputChange,
    handleGoToPersonalReport,
    activeRegionCode,
    activeSidoCode,
    activeSidoOption,
    preCalcNotices,
    validAreaM2,
    quickFundsResult,
    quickAcquisitionCosts,
    quickLoanResult,
    parsedRate,
  } = useApartmentQuickCalc({
    searchMode,
    directInputMode,
    selectedDetail,
    isLoadingDetail,
    detailError,
    manualRegionCode,
    selectedAreaM2,
    purchasePriceWon,
    priceSourceLabel,
    priceModified,
    budget,
  });

  const detailScrollRef = React.useRef<HTMLDivElement | null>(null);
  const detailHeadingRef = React.useRef<HTMLHeadingElement | null>(null);
  const noticeRef = React.useRef<HTMLDivElement | null>(null);
  const hiddenForKeyboard = useVirtualKeyboardHidden();

  // 데스크톱에서 단지 변경 시 상세 스크롤만 맨 위로 복귀
  React.useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
      detailScrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [selectedComplexId]);

  const detailId = selectedDetail?.id;
  // 모바일 상세 진입 완료 시 상세 제목으로 포커스 이동
  React.useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.innerWidth < 1024 &&
      mobileView === 'detail' &&
      !isLoadingDetail &&
      detailId
    ) {
      detailHeadingRef.current?.focus({ preventScroll: true });
    }
  }, [mobileView, isLoadingDetail, detailId]);

  // 사전 안내가 화면에 노출되면 결과를 이어서 볼 수 있게 전환
  React.useEffect(() => {
    const el = noticeRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const scrollRoot =
      typeof window !== 'undefined' && window.innerWidth >= 1024
        ? detailScrollRef.current
        : null;

    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          onSetHasViewedPreCalcNotice(true);
        }
      },
      { root: scrollRoot, threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [
    selectedDetail,
    directInputMode,
    purchasePriceWon,
    onSetHasViewedPreCalcNotice,
  ]);

  const handlePriceInputChange = (rawValue: string) => {
    const next = parseApartmentPriceInput(rawValue, {
      priceSourceLabel,
      priceModified,
      hasSelectedDetail: selectedDetail !== null,
    });
    if (next) {
      onChangePrice(next);
    }
  };

  const detailScopedTrades = React.useMemo(() => {
    if (!selectedDetail) return [];
    if (quickBandScope) {
      return selectedDetail.sales.records.filter(r =>
        matchesAreaFilter(r.exclusiveAreaM2, quickBandScope)
      );
    }
    const groups = buildApartmentAreaGroups(selectedDetail.sales.records);
    const activeGroup =
      groups.find(g => g.groupKey === selectedAreaGroupKey) ??
      (selectedAreaM2 !== null
        ? groups.find(g => g.areasM2.includes(selectedAreaM2))
        : undefined) ??
      groups[0] ??
      null;
    return activeGroup ? activeGroup.records : selectedDetail.sales.records;
  }, [selectedDetail, quickBandScope, selectedAreaGroupKey, selectedAreaM2]);

  const showCalculationPanel =
    directInputMode ||
    (!isLoadingDetail && detailError === null && selectedDetail !== null);

  const focusFieldById = (elementId: string) => {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.scrollIntoView({ behavior: 'auto', block: 'center' });
    el.focus();
  };

  const quickFundPreview =
    validAreaM2 !== null && purchasePriceWon > 0 && quickFundsResult !== null
      ? {
          priceWon: purchasePriceWon,
          priceModified,
          loanWon: desiredLoanWon,
          annualRate: parsedRate,
          termYears,
          requiredCashWon: quickFundsResult.minRequiredCash,
          monthlyPaymentWon: quickLoanResult?.monthlyPayment ?? 0,
          onGoToReport: handleGoToPersonalReport,
          onScrollToCalc: () => focusFieldById('explore-purchase-price'),
        }
      : null;

  return (
    <>
      <div
        ref={detailScrollRef}
        data-testid="explore-detail-scroll"
        className="min-w-0 flex-1 lg:scroll-pt-40 lg:overflow-y-auto"
      >
        <div className="mx-auto w-full max-w-[760px] space-y-4 px-4 pt-2 pb-40 lg:pb-8">
          {mapSlot}

          {detailError ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
            >
              <span className="font-medium">{detailError}</span>
              <div className="flex items-center gap-2">
                {selectedComplexId ? (
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={onRetryDetail}
                  >
                    다시 불러오기
                  </Button>
                ) : null}
                <Button
                  type="button"
                  size="xs"
                  variant="secondary"
                  onClick={onEnterDirectInput}
                >
                  직접 입력으로 계산하기
                </Button>
              </div>
            </div>
          ) : null}

          {staleSaleNotice ? (
            <p
              role="status"
              className="rounded-lg border border-hairline-strong bg-cream-soft px-4 py-2.5 text-xs font-medium text-foreground"
            >
              목록에서 고른 거래가 최신 상세 내역과 달라 목록을 새로
              불러왔습니다. 아래 거래 내역이나 희망 매수가를 직접 선택해 주세요.
            </p>
          ) : null}

          {isLoadingDetail ? (
            <Card aria-busy="true" aria-label="단지 상세 정보 불러오는 중">
              <CardHeader className="space-y-2 pb-3">
                <div className="h-6 w-48 animate-pulse rounded bg-surface motion-reduce:animate-none" />
                <div className="h-4 w-72 animate-pulse rounded bg-surface motion-reduce:animate-none" />
                <div className="flex gap-2 pt-1">
                  <div className="h-7 w-16 animate-pulse rounded-md bg-surface motion-reduce:animate-none" />
                  <div className="h-7 w-16 animate-pulse rounded-md bg-surface motion-reduce:animate-none" />
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="h-9 w-44 animate-pulse rounded bg-surface motion-reduce:animate-none" />
                <div className="h-36 w-full animate-pulse rounded bg-surface motion-reduce:animate-none" />
              </CardContent>
            </Card>
          ) : !directInputMode && selectedDetail ? (
            <ApartmentDetailView
              complex={selectedDetail}
              renderAddress={(label, address) => (
                <ApartmentAddress
                  key={address}
                  label={label}
                  address={address}
                />
              )}
              searchSourceLabel={searchSourceLabel}
              searchAsOfDate={searchAsOfDate}
              selectedAreaGroupKey={selectedAreaGroupKey}
              selectedAreaM2={selectedAreaM2}
              selectedSaleId={selectedSaleId}
              quickBandScope={quickBandScope}
              showAllTrades={showAllTrades}
              quickFundPreview={quickFundPreview}
              headingRef={detailHeadingRef}
              sectionLoads={sectionLoads}
              onLoadSection={onLoadSection}
              chartSlot={
                detailScopedTrades.length >= 5 ? (
                  <DynamicApartmentPriceChart
                    records={detailScopedTrades}
                    selectedSaleId={priceModified ? null : selectedSaleId}
                    onSelectSalePrice={onSelectSalePrice}
                  />
                ) : undefined
              }
              onSelectAreaGroup={onSelectAreaGroup}
              onSelectAreaRaw={onSelectAreaRaw}
              onSelectSalePrice={onSelectSalePrice}
              onToggleShowAllTrades={onToggleShowAllTrades}
              onFocusManualInput={() =>
                focusFieldById('explore-purchase-price')
              }
            />
          ) : null}

          {showCalculationPanel ? (
            <ApartmentCalculationPanel
              directInputMode={directInputMode || !selectedDetail}
              regionOptions={regionOptions}
              activeSidoCode={activeSidoCode}
              activeRegionCode={activeRegionCode}
              activeDistricts={activeSidoOption?.districts ?? []}
              selectedAreaM2={selectedAreaM2}
              purchasePriceWon={purchasePriceWon}
              priceFieldVersion={priceFieldVersion}
              priceDefaultText={priceDefaultText}
              priceSourceLabel={priceSourceLabel}
              priceModified={priceModified}
              defaultLoanWon={defaultLoanWon}
              loanSource={loanSource}
              heldCashWon={budget?.heldCashWon ?? null}
              desiredLoanWon={desiredLoanWon}
              ownedHouseCount={ownedHouseCount}
              reliefType={reliefType}
              annualRateText={annualRateText}
              termYears={termYears}
              repaymentMethod={repaymentMethod}
              conditionsExpanded={conditionsExpanded}
              preCalcNotices={preCalcNotices}
              landPermitAsOf={getKstIsoDate()}
              hasViewedPreCalcNotice={hasViewedPreCalcNotice}
              quickAcquisitionCosts={quickAcquisitionCosts}
              quickMinRequiredCash={
                quickFundsResult ? quickFundsResult.minRequiredCash : null
              }
              quickMonthlyPayment={
                quickLoanResult ? quickLoanResult.monthlyPayment : null
              }
              noticeRef={noticeRef}
              onChangeSido={sidoCode => {
                const nextSido = regionOptions.find(
                  item => item.code === sidoCode
                );
                if (nextSido?.districts[0]) {
                  onChangeManualRegionCode(nextSido.districts[0].code);
                }
              }}
              onChangeDistrict={onChangeManualRegionCode}
              onChangeAreaM2={raw => {
                const trimmed = raw.trim();
                if (trimmed === '') {
                  onChangeAreaM2(null);
                  return;
                }
                const val = Number.parseFloat(trimmed);
                if (Number.isFinite(val) && val > 0) {
                  onChangeAreaM2(val);
                }
              }}
              onChangePurchasePrice={handlePriceInputChange}
              onChangeLoanAmount={handleLoanInputChange}
              onChangeOwnedHouseCount={setOwnedHouseCount}
              onChangeReliefType={setReliefType}
              onChangeAnnualRate={setAnnualRateText}
              onChangeTermYears={setTermYears}
              onChangeRepaymentMethod={setRepaymentMethod}
              onToggleConditions={() => setConditionsExpanded(prev => !prev)}
              onNoticeVisibleClick={() => onSetHasViewedPreCalcNotice(true)}
              onGoToReport={handleGoToPersonalReport}
            />
          ) : null}
        </div>
      </div>

      <ApartmentCalculationBar
        visible={directInputMode || selectedComplexId !== null}
        hiddenForKeyboard={hiddenForKeyboard}
        isLoadingDetail={isLoadingDetail}
        detailError={detailError}
        hasComplexId={selectedComplexId !== null}
        hasArea={validAreaM2 !== null}
        hasPrice={purchasePriceWon > 0}
        hasViewedPreCalcNotice={hasViewedPreCalcNotice}
        requiredCashWon={
          quickFundsResult ? quickFundsResult.minRequiredCash : null
        }
        monthlyPaymentWon={quickLoanResult ? quickLoanResult.monthlyPayment : 0}
        onRetryDetail={onRetryDetail}
        onEnterDirectInput={onEnterDirectInput}
        onFocusMissingArea={() => focusFieldById('explore-area-m2')}
        onFocusMissingPrice={() => focusFieldById('explore-purchase-price')}
        onScrollToNoticeAndConfirm={() => {
          onSetHasViewedPreCalcNotice(true);
          noticeRef.current?.scrollIntoView({
            behavior: 'auto',
            block: 'start',
          });
          noticeRef.current?.focus({ preventScroll: true });
        }}
        onGoToReport={handleGoToPersonalReport}
      />
    </>
  );
}
