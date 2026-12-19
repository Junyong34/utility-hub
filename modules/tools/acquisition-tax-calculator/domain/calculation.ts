import {
  resolveHousingRegion,
  type HousingRegion,
} from '../../../housing-region/public.ts';
import {
  calculateAcquisitionTax,
  calculateBaseAcquisitionTax,
  calculateLocalEducationTax,
  calculateLocalEducationTaxBase,
  calculateRuralSpecialTax,
  getAcquisitionTaxDeadline,
  getHeavyAcquisitionTaxRate,
  resolveAcquisitionTaxRelief,
  type AcquisitionTaxDeadline,
  type AcquisitionTaxReliefSummary,
  type HomeBuyingInput,
} from '../../home-buying-funds-calculator/public.ts';

export const HOUSES_AFTER_OPTIONS = ['1', '2', '3', '4+'] as const;
export type HousesAfterPurchase = (typeof HOUSES_AFTER_OPTIONS)[number];

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export interface AcquisitionTaxInput {
  salePrice: number;
  regionCode: string;
  isOver85m2: boolean;
  housesAfter: HousesAfterPurchase;
  isFirstTime: boolean;
  isTempTwoHouse: boolean;
  paidBeforeLandPermit?: boolean;
  acquisitionDate?: string;
  registrationDate?: string;
}

export interface AcquisitionTaxResult {
  salePrice: number;
  regionCode: string;
  region: HousingRegion;
  housesAfter: HousesAfterPurchase;
  ownedHouseCount: 0 | 1 | 2 | 3;
  isOver85m2: boolean;
  isFirstTime: boolean;
  isTempTwoHouse: boolean;
  baseAcquisitionTax: number;
  acquisitionTax: number;
  localEducationTax: number;
  ruralSpecialTax: number;
  totalTax: number;
  appliedAcquisitionRatePercent: number;
  effectiveAcquisitionRatePercent: number;
  effectiveTotalRatePercent: number;
  heavyTaxRate: 0.08 | 0.12 | null;
  taxRegimeLabel: string;
  localEducationFormulaLabel: string;
  ruralSpecialFormulaLabel: string;
  relief: AcquisitionTaxReliefSummary;
  ruralSpecialTaxNeedsReview: boolean;
  deadline: AcquisitionTaxDeadline | null;
  deadlineError: string | null;
}

/**
 * UI의 "취득 후 보유 주택 수"(1 | 2 | 3 | 4+)를
 * `HomeBuyingInput.houseCount`(취득 전 보유 주택 수 0 | 1 | 2 | 3)로 변환한다.
 */
export function mapHousesAfterToOwnedHouseCount(
  housesAfter: HousesAfterPurchase
): 0 | 1 | 2 | 3 {
  switch (housesAfter) {
    case '1':
      return 0;
    case '2':
      return 1;
    case '3':
      return 2;
    case '4+':
      return 3;
  }
}

export function isValidIsoDateString(
  value: string | undefined
): value is string {
  if (!value || !ISO_DATE_PATTERN.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * 단독 취득세 계산기 입력을 비용계산기의 `HomeBuyingInput` 계약으로 변환한다.
 * 조정대상지역 여부는 대출 규제의 `isRegulated`가 아니라 반드시 `region.isTaxAdjusted`를 사용한다.
 */
export function toHomeBuyingTaxInput(input: AcquisitionTaxInput): {
  homeBuyingInput: HomeBuyingInput;
  region: HousingRegion;
  ownedHouseCount: 0 | 1 | 2 | 3;
} {
  const region = resolveHousingRegion(input.regionCode);
  if (!region) {
    throw new RangeError(
      `지원하지 않는 소재지 코드입니다: ${input.regionCode}`
    );
  }

  const normalizedSalePrice =
    typeof input.salePrice === 'number' && Number.isFinite(input.salePrice)
      ? Math.max(0, Math.floor(input.salePrice))
      : 0;
  const ownedHouseCount = mapHousesAfterToOwnedHouseCount(input.housesAfter);

  const homeBuyingInput: HomeBuyingInput = {
    purchaseType: 'resale',
    salePrice: normalizedSalePrice,
    loanAmount: 0,
    currentCash: 0,
    downPaymentRatio: 10,
    hasDefenseFund: false,
    hasDownPaymentPaid: false,
    isAdjustedArea: region.isTaxAdjusted,
    houseCount: ownedHouseCount,
    isOver85m2: input.isOver85m2,
    isFirstTime: input.isFirstTime,
    acquisitionTaxReliefType: input.isFirstTime ? 'first-time' : 'none',
    isTempTwoHouse: input.isTempTwoHouse,
    standardPrice: 0,
    regionCode: input.regionCode,
    regionalType: region.defenseFundZone,
    ...(isValidIsoDateString(input.acquisitionDate)
      ? { acquisitionDate: input.acquisitionDate }
      : {}),
    ...(isValidIsoDateString(input.registrationDate)
      ? { registrationDate: input.registrationDate }
      : {}),
    brokerageFeePreset: 'auto',
    lawyerFeePreset: 'auto',
    cleaningFeePreset: 'none',
    movingFeePreset: 'small',
    interiorFeePreset: 'none',
    contingencyRatio: 5,
  };

  return { homeBuyingInput, region, ownedHouseCount };
}

function resolveTaxRegimeLabel({
  housesAfter,
  heavyTaxRate,
  isTaxAdjusted,
  isTempTwoHouse,
  hasRelief,
}: {
  housesAfter: HousesAfterPurchase;
  heavyTaxRate: 0.08 | 0.12 | null;
  isTaxAdjusted: boolean;
  isTempTwoHouse: boolean;
  hasRelief: boolean;
}): string {
  if (heavyTaxRate === 0.12) {
    return housesAfter === '3'
      ? '조정대상지역 3주택 중과 (12%)'
      : '4주택 이상 중과 (12%)';
  }
  if (heavyTaxRate === 0.08) {
    return housesAfter === '2'
      ? '조정대상지역 2주택 중과 (8%)'
      : '비조정지역 3주택 중과 (8%)';
  }
  if (housesAfter === '2' && isTempTwoHouse) {
    return '일시적 2주택 (1주택 표준세율 적용)';
  }
  if (housesAfter === '2' && !isTaxAdjusted) {
    return '비조정지역 2주택 (표준세율 적용)';
  }
  if (hasRelief) {
    return '1주택 표준세율 + 생애최초 감면';
  }
  return '1주택 표준세율 (1~3%)';
}

function roundToTwoDecimals(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calculateAcquisitionTaxBreakdown(
  input: AcquisitionTaxInput
): AcquisitionTaxResult {
  const { homeBuyingInput, region, ownedHouseCount } =
    toHomeBuyingTaxInput(input);
  const salePrice = homeBuyingInput.salePrice;

  const baseAcquisitionTax = calculateBaseAcquisitionTax(homeBuyingInput);
  const relief = resolveAcquisitionTaxRelief(
    homeBuyingInput,
    baseAcquisitionTax
  );
  const acquisitionTax = calculateAcquisitionTax(homeBuyingInput);
  const localEducationTax = calculateLocalEducationTax(
    calculateLocalEducationTaxBase(homeBuyingInput, acquisitionTax)
  );
  const ruralSpecialTax = calculateRuralSpecialTax(homeBuyingInput);
  const totalTax = acquisitionTax + localEducationTax + ruralSpecialTax;
  const heavyTaxRate = getHeavyAcquisitionTaxRate(homeBuyingInput);

  const appliedAcquisitionRatePercent =
    heavyTaxRate !== null
      ? roundToTwoDecimals(heavyTaxRate * 100)
      : salePrice > 0
        ? roundToTwoDecimals((baseAcquisitionTax / salePrice) * 100)
        : 0;

  const effectiveAcquisitionRatePercent =
    salePrice > 0 ? roundToTwoDecimals((acquisitionTax / salePrice) * 100) : 0;
  const effectiveTotalRatePercent =
    salePrice > 0 ? roundToTwoDecimals((totalTax / salePrice) * 100) : 0;

  const isHeavyTaxed = heavyTaxRate !== null;
  const localEducationFormulaLabel = isHeavyTaxed
    ? '매매가 × 0.4% (다주택 중과)'
    : relief.appliedDeduction > 0
      ? '감면 전 산출세액 × 10%'
      : '산출세액 × 10%';

  const ruralSpecialFormulaLabel = !input.isOver85m2
    ? '전용 85㎡ 이하 비과세'
    : heavyTaxRate === 0.12
      ? '매매가 × 1.0% (12% 중과)'
      : heavyTaxRate === 0.08
        ? '매매가 × 0.6% (8% 중과)'
        : '매매가 × 0.2% (85㎡ 초과)';

  const ruralSpecialTaxNeedsReview =
    input.isOver85m2 && relief.appliedDeduction > 0;

  let deadline: AcquisitionTaxDeadline | null = null;
  let deadlineError: string | null = null;
  if (!input.paidBeforeLandPermit && input.acquisitionDate?.trim()) {
    try {
      deadline = getAcquisitionTaxDeadline({
        acquisitionDate: input.acquisitionDate,
        registrationDate:
          input.registrationDate && input.registrationDate.trim() !== ''
            ? input.registrationDate
            : undefined,
      });
    } catch (error) {
      deadlineError =
        error instanceof Error
          ? error.message
          : '날짜 형식을 다시 확인해 주세요.';
    }
  }

  const taxRegimeLabel = resolveTaxRegimeLabel({
    housesAfter: input.housesAfter,
    heavyTaxRate,
    isTaxAdjusted: region.isTaxAdjusted,
    isTempTwoHouse: input.isTempTwoHouse,
    hasRelief: relief.appliedDeduction > 0,
  });

  return {
    salePrice,
    regionCode: input.regionCode,
    region,
    housesAfter: input.housesAfter,
    ownedHouseCount,
    isOver85m2: input.isOver85m2,
    isFirstTime: input.isFirstTime,
    isTempTwoHouse: input.isTempTwoHouse,
    baseAcquisitionTax,
    acquisitionTax,
    localEducationTax,
    ruralSpecialTax,
    totalTax,
    appliedAcquisitionRatePercent,
    effectiveAcquisitionRatePercent,
    effectiveTotalRatePercent,
    heavyTaxRate,
    taxRegimeLabel,
    localEducationFormulaLabel,
    ruralSpecialFormulaLabel,
    relief,
    ruralSpecialTaxNeedsReview,
    deadline,
    deadlineError,
  };
}

/**
 * 주택 구입 비용 계산기로 현재 조건을 그대로 전달하는 경로를 만든다.
 */
export function buildHomeBuyingFundsHandoffPath(
  input: AcquisitionTaxInput
): string {
  const { homeBuyingInput, region, ownedHouseCount } =
    toHomeBuyingTaxInput(input);
  const search = new URLSearchParams({
    regionCode: input.regionCode,
    isAdjustedArea: String(region.isTaxAdjusted),
    regionalType: region.defenseFundZone,
    ownedHouseCount: String(ownedHouseCount),
    isOver85m2: String(input.isOver85m2),
    isFirstTime: String(ownedHouseCount === 0 && input.isFirstTime),
    acquisitionTaxReliefType:
      ownedHouseCount === 0 && input.isFirstTime ? 'first-time' : 'none',
    isTempTwoHouse: String(ownedHouseCount === 1 && input.isTempTwoHouse),
  });

  if (!input.paidBeforeLandPermit && homeBuyingInput.acquisitionDate) {
    search.set('acquisitionDate', homeBuyingInput.acquisitionDate);
  }
  if (!input.paidBeforeLandPermit && homeBuyingInput.registrationDate) {
    search.set('registrationDate', homeBuyingInput.registrationDate);
  }

  return `/tools/home-buying-funds-calculator?${search.toString()}`;
}
