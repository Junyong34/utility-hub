import {
  listRegionOptions,
  resolveHousingRegion,
  type HousingRegion,
  type SidoOption,
} from '../../housing-region/public.ts';
import {
  buildPreCalcNotices,
  type PreCalcNotice,
} from '../../purchase-report/public.ts';
import {
  calculateHomeBuyingFunds,
  type HomeBuyingResult,
} from '../../tools/home-buying-funds-calculator/public.ts';
import {
  calculateLoan,
  type LoanCalculationResult,
  type RepaymentMethod,
} from '../../tools/loan-calculator/public.ts';
import type {
  ApartmentDataMode,
  ApartmentDetail,
  ApartmentSectionStatus,
} from './contract.ts';

export type ExploreReliefType = 'none' | 'first-time' | 'newborn';

export interface ApartmentQuickCalcConditions {
  ownedHouseCount: number;
  reliefType: ExploreReliefType;
  desiredLoanWon: number;
  annualRateText: string;
  termYears: number;
  repaymentMethod: RepaymentMethod;
}

export const DEFAULT_QUICK_CALC_CONDITIONS: ApartmentQuickCalcConditions = {
  ownedHouseCount: 0,
  reliefType: 'none',
  desiredLoanWon: 400_000_000,
  annualRateText: '4.0',
  termYears: 30,
  repaymentMethod: 'equal-payment',
};

export interface ApartmentReportHandoffInput {
  complexName?: string;
  address?: string;
  regionCode: string;
  exclusiveAreaM2?: number;
  purchasePriceWon: number;
  priceSourceLabel: string;
  priceModified: boolean;
  isSampleData: boolean;
  estimatedMonthlyManagementFeeWon?: number;
  managementFeeReferenceMonth?: string;
  managementFeeStatus?: Exclude<ApartmentSectionStatus, 'deferred'>;
  ownedHouseCount?: number;
  isFirstTime?: boolean;
  acquisitionTaxReliefType?: ExploreReliefType;
  heldCashWon?: number;
  annualIncomeWon?: number;
  desiredLoanWon?: number;
  annualRate?: number;
  termMonths?: number;
  repaymentMethod?: RepaymentMethod;
}

export interface ComputeApartmentQuickCalculationInput {
  directInputMode: boolean;
  selectedDetail: ApartmentDetail | null;
  isLoadingDetail: boolean;
  detailError: string | null;
  manualRegionCode: string;
  selectedAreaM2: number | null;
  purchasePriceWon: number;
  conditions: ApartmentQuickCalcConditions;
  /** 대출 약정액에서 방공제를 뺀 실수령액으로 필요 현금을 계산할지 */
  deductDefenseFund?: boolean;
  regionOptions?: readonly SidoOption[];
}

export interface ApartmentQuickCalculationResult {
  activeRegionCode: string;
  activeRegion: HousingRegion | null;
  activeSidoCode: string;
  activeSidoOption: SidoOption | undefined;
  parsedRate: number;
  managementFeeSource: 'complex-reference' | 'none';
  preCalcNotices: PreCalcNotice[];
  validAreaM2: number | null;
  canCalculate: boolean;
  quickFundsResult: HomeBuyingResult | null;
  quickAcquisitionCosts: number;
  quickLoanResult: LoanCalculationResult | null;
}

export interface BuildApartmentReportHandoffInput {
  searchMode: ApartmentDataMode;
  directInputMode: boolean;
  selectedDetail: ApartmentDetail | null;
  canCalculate: boolean;
  validAreaM2: number | null;
  activeRegionCode: string;
  parsedRate: number;
  purchasePriceWon: number;
  priceSourceLabel: string;
  priceModified: boolean;
  conditions: ApartmentQuickCalcConditions;
  /** 예산을 입력했다면 리포트에서 다시 묻지 않도록 함께 보낸다. */
  budget?: { heldCashWon: number; annualIncomeWon: number } | null;
}

export function findSidoForDistrict(
  districtCode: string,
  regionOptions: readonly SidoOption[] = listRegionOptions()
): string {
  const matched = regionOptions.find(sido =>
    sido.districts.some(district => district.code === districtCode)
  );
  return matched?.code ?? regionOptions[0]?.code ?? '11';
}

export function resolveDirectInputRegionCode({
  confirmedDistrictCode,
  manualOverrideRegionCode,
}: {
  confirmedDistrictCode: string;
  manualOverrideRegionCode: string | null;
}): string {
  return manualOverrideRegionCode ?? confirmedDistrictCode;
}

/** 단지 상세의 간편 계산과 예산 역산이 함께 쓰는 필요 현금 계산 */
export function calculateApartmentFunds({
  regionCode,
  priceWon,
  areaM2,
  loanWon,
  conditions,
  deductDefenseFund,
}: {
  regionCode: string;
  priceWon: number;
  areaM2: number;
  loanWon: number;
  conditions: Pick<
    ApartmentQuickCalcConditions,
    'ownedHouseCount' | 'reliefType'
  >;
  deductDefenseFund: boolean;
}): HomeBuyingResult {
  const region = resolveHousingRegion(regionCode);
  return calculateHomeBuyingFunds({
    purchaseType: 'resale',
    salePrice: priceWon,
    loanAmount: loanWon,
    currentCash: 0,
    downPaymentRatio: 10,
    hasDefenseFund: deductDefenseFund,
    hasDownPaymentPaid: false,
    isAdjustedArea: region?.isTaxAdjusted ?? false,
    houseCount: conditions.ownedHouseCount,
    isOver85m2: areaM2 > 85,
    isFirstTime: conditions.reliefType === 'first-time',
    acquisitionTaxReliefType: conditions.reliefType,
    isTempTwoHouse: false,
    standardPrice: Math.round(priceWon * 0.7),
    ...(region ? { regionCode } : {}),
    regionalType: region?.defenseFundZone ?? 'overconcentration',
    brokerageFeePreset: 'auto',
    lawyerFeePreset: 'auto',
    cleaningFeePreset: 'none',
    movingFeePreset: 'small',
    interiorFeePreset: 'none',
    manualManagementDeposit: 0,
    contingencyRatio: 5,
  });
}

export function computeApartmentQuickCalculation({
  directInputMode,
  selectedDetail,
  isLoadingDetail,
  detailError,
  manualRegionCode,
  selectedAreaM2,
  purchasePriceWon,
  conditions,
  deductDefenseFund = false,
  regionOptions = listRegionOptions(),
}: ComputeApartmentQuickCalculationInput): ApartmentQuickCalculationResult {
  const activeRegionCode =
    !directInputMode && selectedDetail
      ? selectedDetail.districtCode
      : manualRegionCode;
  const activeRegion = resolveHousingRegion(activeRegionCode);
  const activeSidoCode = findSidoForDistrict(activeRegionCode, regionOptions);
  const activeSidoOption = regionOptions.find(
    item => item.code === activeSidoCode
  );
  const parsedRate = Math.max(
    0,
    Number.parseFloat(conditions.annualRateText) || 0
  );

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

  const validAreaM2 =
    selectedAreaM2 !== null && selectedAreaM2 > 0 ? selectedAreaM2 : null;
  const canCalculate =
    !isLoadingDetail &&
    detailError === null &&
    (directInputMode || selectedDetail !== null) &&
    purchasePriceWon > 0 &&
    validAreaM2 !== null;

  const quickFundsResult =
    canCalculate && validAreaM2 !== null
      ? calculateApartmentFunds({
          regionCode: activeRegionCode,
          priceWon: purchasePriceWon,
          areaM2: validAreaM2,
          loanWon: conditions.desiredLoanWon,
          conditions,
          deductDefenseFund,
        })
      : null;

  const quickAcquisitionCosts = quickFundsResult
    ? quickFundsResult.breakdown
        .filter(item => item.id !== 'down-payment' && item.id !== 'balance')
        .reduce((sum, item) => sum + item.amount, 0)
    : 0;

  const quickLoanResult =
    conditions.desiredLoanWon > 0
      ? calculateLoan(
          conditions.desiredLoanWon,
          parsedRate,
          Math.max(12, conditions.termYears * 12),
          conditions.repaymentMethod,
          false
        )
      : null;

  return {
    activeRegionCode,
    activeRegion,
    activeSidoCode,
    activeSidoOption,
    parsedRate,
    managementFeeSource,
    preCalcNotices,
    validAreaM2,
    canCalculate,
    quickFundsResult,
    quickAcquisitionCosts,
    quickLoanResult,
  };
}

export function buildApartmentReportHandoffPayload({
  searchMode,
  directInputMode,
  selectedDetail,
  canCalculate,
  validAreaM2,
  activeRegionCode,
  parsedRate,
  purchasePriceWon,
  priceSourceLabel,
  priceModified,
  conditions,
  budget = null,
}: BuildApartmentReportHandoffInput): ApartmentReportHandoffInput | null {
  if (!canCalculate || validAreaM2 === null) {
    return null;
  }

  const complexName =
    !directInputMode && selectedDetail
      ? selectedDetail.phaseLabel
        ? `${selectedDetail.name} (${selectedDetail.phaseLabel})`
        : selectedDetail.name
      : undefined;
  const address =
    !directInputMode && selectedDetail ? selectedDetail.roadAddress : undefined;

  return {
    ...(complexName ? { complexName } : {}),
    ...(address ? { address } : {}),
    regionCode: activeRegionCode,
    exclusiveAreaM2: validAreaM2,
    purchasePriceWon: Math.max(0, purchasePriceWon),
    priceSourceLabel: priceSourceLabel || '직접 입력한 매수 희망가',
    priceModified,
    isSampleData:
      !directInputMode && selectedDetail
        ? selectedDetail.isSampleData
        : searchMode === 'sample',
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
      ? {
          // 조회하지 않은 관리비는 리포트에서 자료 없음과 같이 직접 입력받는다.
          managementFeeStatus:
            selectedDetail.managementFee.status === 'deferred'
              ? ('missing' as const)
              : selectedDetail.managementFee.status,
        }
      : {}),
    ...(budget
      ? {
          heldCashWon: budget.heldCashWon,
          annualIncomeWon: budget.annualIncomeWon,
        }
      : {}),
    ownedHouseCount: conditions.ownedHouseCount,
    isFirstTime: conditions.reliefType === 'first-time',
    acquisitionTaxReliefType: conditions.reliefType,
    desiredLoanWon: Math.max(0, conditions.desiredLoanWon),
    annualRate: parsedRate,
    termMonths: Math.max(12, conditions.termYears * 12),
    repaymentMethod: conditions.repaymentMethod,
  };
}
