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

export interface HomeHeroCostItem {
  label: string;
  amount: number;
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
  /** 합계에 들어간 0원이 아닌 세금 항목 */
  taxItems: HomeHeroCostItem[];
  brokerageFee: number;
  nationalHousingBond: number;
  otherCostsTotal: number;
  /** 합계에 들어간 0원이 아닌 기타 비용 항목 */
  otherItems: HomeHeroCostItem[];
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

  const extraItems = result.breakdown.filter(
    item =>
      item.id !== 'down-payment' && item.id !== 'balance' && item.amount > 0
  );
  const toCostItem = ({ label, amount }: HomeHeroCostItem) => ({
    label,
    amount,
  });
  const sumAmounts = (items: readonly HomeHeroCostItem[]) =>
    items.reduce((sum, item) => sum + item.amount, 0);
  const taxItems = extraItems
    .filter(item => item.category === 'public')
    .map(toCostItem);
  const otherItems = extraItems
    .filter(item => item.category !== 'public')
    .map(toCostItem);
  const taxesTotal = sumAmounts(taxItems);

  const brokerageFee = amountOf('brokerage-fee');
  const nationalHousingBond = amountOf('national-housing-bond');
  const otherCostsTotal = sumAmounts(otherItems);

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
    acquisitionTax: amountOf('acquisition-tax'),
    localEducationTax: amountOf('local-education-tax'),
    contractStampTax: amountOf('contract-stamp-tax'),
    taxesTotal,
    taxItems,
    brokerageFee,
    nationalHousingBond,
    otherCostsTotal,
    otherItems,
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
