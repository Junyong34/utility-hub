'use client';

import * as React from 'react';
import { listRegionOptions } from '@/modules/housing-region/public';
import type { RepaymentMethod } from '@/modules/tools/loan-calculator/public';
import { useKstDate } from '@/shared/client/use-kst-date';
import { writeHandoff } from '@/shared/client/session-handoff';
import {
  formatNumberWithCommas,
  parseWonAmount,
} from '@/shared/domain/money-formatting';
import {
  DEFAULT_QUICK_CALC_CONDITIONS,
  buildApartmentReportHandoffPayload,
  calculateBudgetLoanWon,
  computeApartmentQuickCalculation,
  type ApartmentBudget,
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
  budget: ApartmentBudget | null;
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
  budget,
}: UseApartmentQuickCalcOptions) {
  const [ownedHouseCount, setOwnedHouseCount] = React.useState<number>(
    budget?.ownedHouseCount ?? DEFAULT_QUICK_CALC_CONDITIONS.ownedHouseCount
  );
  const [reliefType, setReliefType] = React.useState<ExploreReliefType>(
    budget?.reliefType ?? DEFAULT_QUICK_CALC_CONDITIONS.reliefType
  );
  const [loanEdit, setLoanEdit] = React.useState<{
    defaultLoanWon: number;
    loanWon: number;
  } | null>(null);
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

  const regionCode =
    !directInputMode && selectedDetail
      ? selectedDetail.districtCode
      : manualRegionCode;
  const asOfDate = useKstDate();
  const estimate = React.useMemo(
    () =>
      budget && asOfDate && purchasePriceWon > 0
        ? calculateBudgetLoanWon({
            regionCode,
            priceWon: purchasePriceWon,
            annualIncomeWon: budget.cashOnly ? 0 : budget.annualIncomeWon,
            conditions: {
              ownedHouseCount,
              reliefType,
              annualRateText,
              termYears,
              repaymentMethod,
            },
            asOfDate,
          })
        : budget
          ? 0
          : DEFAULT_QUICK_CALC_CONDITIONS.desiredLoanWon,
    [
      budget,
      asOfDate,
      purchasePriceWon,
      regionCode,
      ownedHouseCount,
      reliefType,
      annualRateText,
      termYears,
      repaymentMethod,
    ]
  );
  const defaultLoanWon = estimate ?? 0;
  const edited =
    loanEdit !== null &&
    (estimate === null || loanEdit.defaultLoanWon === defaultLoanWon);
  const desiredLoanWon = edited ? loanEdit.loanWon : defaultLoanWon;
  const loanSource = edited
    ? '직접 입력'
    : estimate === null
      ? '대출 기준 확인 중 · 원금을 직접 입력하세요'
      : !budget
        ? '예시 금액'
        : budget.cashOnly || !budget.annualIncomeWon || !purchasePriceWon
          ? '현금 기준'
          : ownedHouseCount > 0 && !estimate
            ? '보유 주택 조건 확인 필요'
            : '연소득으로 추정한 한도';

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
        deductDefenseFund: budget !== null,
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
      budget,
    ]
  );

  const handleLoanInputChange = React.useCallback(
    (rawValue: string) => {
      const loanWon = rawValue.trim() === '' ? 0 : parseWonAmount(rawValue);
      if (loanWon !== null) setLoanEdit({ defaultLoanWon, loanWon });
    },
    [defaultLoanWon]
  );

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
      budget,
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
    budget,
  ]);

  return {
    regionOptions: REGION_OPTIONS,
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
    ...calculation,
  };
}
