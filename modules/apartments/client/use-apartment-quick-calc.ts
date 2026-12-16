'use client';

import * as React from 'react';
import { listRegionOptions } from '@/modules/housing-region/public';
import type { RepaymentMethod } from '@/modules/tools/loan-calculator/public';
import { writeHandoff } from '@/shared/client/session-handoff';
import {
  formatNumberWithCommas,
  parseWonAmount,
} from '@/shared/domain/money-formatting';
import {
  DEFAULT_QUICK_CALC_CONDITIONS,
  buildApartmentReportHandoffPayload,
  computeApartmentQuickCalculation,
  type ApartmentDataMode,
  type ApartmentDetail,
  type ApartmentReportHandoffInput,
  type ExploreReliefType,
} from '../public.ts';

export const APARTMENT_REPORT_PATH = '/home-buying/apartments/report';

const REGION_OPTIONS = listRegionOptions();

export interface ApartmentPriceDraftUpdate {
  purchasePriceWon: number;
  priceDefaultText: string;
  priceSourceLabel: string;
  priceModified: boolean;
}

export function parseApartmentPriceInput(
  rawValue: string,
  current: {
    priceSourceLabel: string;
    priceModified: boolean;
    hasSelectedDetail: boolean;
  }
): ApartmentPriceDraftUpdate | null {
  const parsed = parseWonAmount(rawValue);
  if (parsed !== null) {
    const nextLabel = current.priceSourceLabel.startsWith('직접 수정함')
      ? current.priceSourceLabel
      : current.hasSelectedDetail && current.priceSourceLabel
        ? `직접 수정함 (기준: ${current.priceSourceLabel})`
        : '직접 입력한 매수 희망가';
    return {
      purchasePriceWon: parsed,
      priceDefaultText: formatNumberWithCommas(parsed),
      priceSourceLabel: nextLabel,
      priceModified: true,
    };
  }
  if (rawValue.trim() === '') {
    return {
      purchasePriceWon: 0,
      priceDefaultText: '',
      priceSourceLabel: current.priceSourceLabel,
      priceModified: current.priceModified,
    };
  }
  return null;
}

export function submitApartmentReportHandoff(
  payload: ApartmentReportHandoffInput
): boolean {
  const saved = writeHandoff('zento:apartment-report-handoff:v1', payload);
  window.location.assign(APARTMENT_REPORT_PATH);
  return saved;
}

export interface UseApartmentQuickCalcOptions {
  searchMode: ApartmentDataMode;
  directInputMode: boolean;
  selectedDetail: ApartmentDetail | null;
  isLoadingDetail: boolean;
  detailError: string | null;
  manualRegionCode: string;
  selectedAreaM2: number | null;
  purchasePriceWon: number;
  priceSourceLabel: string;
  priceModified: boolean;
}

export function useApartmentQuickCalc({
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
}: UseApartmentQuickCalcOptions) {
  const [ownedHouseCount, setOwnedHouseCount] = React.useState<number>(
    DEFAULT_QUICK_CALC_CONDITIONS.ownedHouseCount
  );
  const [reliefType, setReliefType] = React.useState<ExploreReliefType>(
    DEFAULT_QUICK_CALC_CONDITIONS.reliefType
  );
  const [desiredLoanWon, setDesiredLoanWon] = React.useState<number>(
    DEFAULT_QUICK_CALC_CONDITIONS.desiredLoanWon
  );
  const [annualRateText, setAnnualRateText] = React.useState<string>(
    DEFAULT_QUICK_CALC_CONDITIONS.annualRateText
  );
  const [termYears, setTermYears] = React.useState<number>(
    DEFAULT_QUICK_CALC_CONDITIONS.termYears
  );
  const [repaymentMethod, setRepaymentMethod] = React.useState<RepaymentMethod>(
    DEFAULT_QUICK_CALC_CONDITIONS.repaymentMethod
  );
  const [conditionsExpanded, setConditionsExpanded] = React.useState(false);

  const conditions = React.useMemo(
    () => ({
      ownedHouseCount,
      reliefType,
      desiredLoanWon,
      annualRateText,
      termYears,
      repaymentMethod,
    }),
    [
      ownedHouseCount,
      reliefType,
      desiredLoanWon,
      annualRateText,
      termYears,
      repaymentMethod,
    ]
  );

  const calculation = React.useMemo(
    () =>
      computeApartmentQuickCalculation({
        directInputMode,
        selectedDetail,
        isLoadingDetail,
        detailError,
        manualRegionCode,
        selectedAreaM2,
        purchasePriceWon,
        conditions,
        regionOptions: REGION_OPTIONS,
      }),
    [
      directInputMode,
      selectedDetail,
      isLoadingDetail,
      detailError,
      manualRegionCode,
      selectedAreaM2,
      purchasePriceWon,
      conditions,
    ]
  );

  const handleLoanInputChange = React.useCallback((rawValue: string) => {
    const parsed = parseWonAmount(rawValue);
    if (parsed !== null) {
      setDesiredLoanWon(parsed);
    } else if (rawValue.trim() === '') {
      setDesiredLoanWon(0);
    }
  }, []);

  const handleGoToPersonalReport = React.useCallback(() => {
    const payload = buildApartmentReportHandoffPayload({
      searchMode,
      directInputMode,
      selectedDetail,
      canCalculate: calculation.canCalculate,
      validAreaM2: calculation.validAreaM2,
      activeRegionCode: calculation.activeRegionCode,
      parsedRate: calculation.parsedRate,
      purchasePriceWon,
      priceSourceLabel,
      priceModified,
      conditions,
    });
    if (!payload) {
      return;
    }
    submitApartmentReportHandoff(payload);
  }, [
    searchMode,
    directInputMode,
    selectedDetail,
    calculation.canCalculate,
    calculation.validAreaM2,
    calculation.activeRegionCode,
    calculation.parsedRate,
    purchasePriceWon,
    priceSourceLabel,
    priceModified,
    conditions,
  ]);

  return {
    regionOptions: REGION_OPTIONS,
    ownedHouseCount,
    setOwnedHouseCount,
    reliefType,
    setReliefType,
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
    ...calculation,
  };
}
