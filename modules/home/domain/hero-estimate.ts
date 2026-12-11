import {
  resolveHousingRegion,
  type HousingRegion,
} from '../../housing-region/public.ts';
import {
  DEFAULT_CONTINGENCY_RATIO,
  DEFAULT_DOWN_PAYMENT_RATIO,
  DEFAULT_STANDARD_PRICE_RATIO,
  calculateHomeBuyingFunds,
  isNationalHousingBondMetro,
  type HomeBuyingInput,
} from '../../tools/home-buying-funds-calculator/public.ts';

export const HOME_HERO_ASSUMPTION_LABEL =
  '무주택→1주택, 85㎡ 이하, 감면 미적용';

export interface HomeHeroRegionSummary extends HousingRegion {
  regionCode: string;
  isMetro: boolean;
}

export interface HomeHeroEstimate {
  salePrice: number;
  standardPrice: number;
  assumptionLabel: string;
  region: HomeHeroRegionSummary | null;
  acquisitionTax: number;
  localEducationTax: number;
  contractStampTax: number;
  taxesTotal: number;
  brokerageFee: number;
  nationalHousingBond: number;
  otherCostsTotal: number;
  totalExtraCosts: number;
}

export function calculateHomeHeroExtraCosts(
  salePrice: number,
  regionCode?: string | null
): HomeHeroEstimate | null {
  if (!Number.isFinite(salePrice) || salePrice <= 0) {
    return null;
  }

  const normalizedSalePrice = Math.floor(salePrice);
  const trimmedRegionCode = regionCode?.trim() || null;
  const resolvedRegion = trimmedRegionCode
    ? resolveHousingRegion(trimmedRegionCode)
    : null;
  const validRegionCode =
    resolvedRegion && trimmedRegionCode ? trimmedRegionCode : null;

  const isAdjustedArea = resolvedRegion ? resolvedRegion.isTaxAdjusted : false;
  const regionalType = resolvedRegion
    ? resolvedRegion.defenseFundZone
    : 'seoul';
  const isMetro = validRegionCode
    ? isNationalHousingBondMetro(validRegionCode)
    : regionalType === 'seoul' || regionalType === 'metro';
  const standardPrice = Math.floor(
    normalizedSalePrice * DEFAULT_STANDARD_PRICE_RATIO
  );

  const input: HomeBuyingInput = {
    purchaseType: 'resale',
    salePrice: normalizedSalePrice,
    loanAmount: 0,
    currentCash: 0,
    downPaymentRatio: DEFAULT_DOWN_PAYMENT_RATIO,
    hasDefenseFund: false,
    hasDownPaymentPaid: false,
    isAdjustedArea,
    houseCount: 0,
    isOver85m2: false,
    isFirstTime: false,
    acquisitionTaxReliefType: 'none',
    isTempTwoHouse: false,
    standardPrice,
    regionCode: validRegionCode ?? undefined,
    regionalType,
    brokerageFeePreset: 'auto',
    lawyerFeePreset: 'auto',
    cleaningFeePreset: 'none',
    movingFeePreset: 'small',
    interiorFeePreset: 'none',
    contingencyRatio: DEFAULT_CONTINGENCY_RATIO,
  };

  const result = calculateHomeBuyingFunds(input);
  const amountOf = (id: string) =>
    result.breakdown.find(item => item.id === id)?.amount ?? 0;

  const acquisitionTax = amountOf('acquisition-tax');
  const localEducationTax = amountOf('local-education-tax');
  const ruralSpecialTax = amountOf('rural-special-tax');
  const contractStampTax = amountOf('contract-stamp-tax');
  const registrationTax = amountOf('registration-tax');

  const taxesTotal =
    acquisitionTax +
    localEducationTax +
    ruralSpecialTax +
    contractStampTax +
    registrationTax;

  const brokerageFee = amountOf('brokerage-fee');
  const nationalHousingBond = amountOf('national-housing-bond');
  const otherCostsTotal = result.breakdown
    .filter(
      item =>
        item.id !== 'down-payment' &&
        item.id !== 'balance' &&
        item.category !== 'public'
    )
    .reduce((sum, item) => sum + item.amount, 0);

  return {
    salePrice: normalizedSalePrice,
    standardPrice,
    assumptionLabel: HOME_HERO_ASSUMPTION_LABEL,
    region:
      resolvedRegion && validRegionCode
        ? {
            ...resolvedRegion,
            regionCode: validRegionCode,
            isMetro,
          }
        : null,
    acquisitionTax,
    localEducationTax,
    contractStampTax,
    taxesTotal,
    brokerageFee,
    nationalHousingBond,
    otherCostsTotal,
    totalExtraCosts: taxesTotal + otherCostsTotal,
  };
}

function buildToolHref(path: string, regionCode?: string | null): string {
  const params = new URLSearchParams();
  const trimmedRegionCode = regionCode?.trim() || null;
  if (trimmedRegionCode && resolveHousingRegion(trimmedRegionCode)) {
    params.set('regionCode', trimmedRegionCode);
  }
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

export function buildHomeHeroCostCalculatorHref(
  regionCode?: string | null
): string {
  return buildToolHref('/tools/home-buying-funds-calculator', regionCode);
}

export function buildHomeHeroMortgageLimitHref(
  regionCode?: string | null
): string {
  return buildToolHref('/tools/mortgage-limit-calculator', regionCode);
}
