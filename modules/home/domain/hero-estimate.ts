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

export interface HomeHeroEstimateOptions {
  exclusiveAreaM2?: number | null;
  isOver85m2?: boolean | null;
}

function buildAssumptionLabel({
  exclusiveAreaM2,
  isOver85m2,
}: {
  exclusiveAreaM2: number | null;
  isOver85m2: boolean;
}): string {
  if (exclusiveAreaM2 !== null) {
    const areaText = Number(exclusiveAreaM2.toFixed(2));
    return `무주택→1주택, 전용 ${areaText}㎡(${isOver85m2 ? '85㎡ 초과' : '85㎡ 이하'}), 감면 미적용`;
  }
  return isOver85m2
    ? '무주택→1주택, 85㎡ 초과, 감면 미적용'
    : HOME_HERO_ASSUMPTION_LABEL;
}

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
  /** 중개보수를 제외한 기타 부대비용 항목 */
  nonBrokerageOtherItems: HomeHeroCostItem[];
  /** 중개보수를 제외한 기타 부대비용 합계 */
  nonBrokerageOtherCostsTotal: number;
  totalExtraCosts: number;
}

export function calculateHomeHeroExtraCosts(
  salePrice: number,
  regionCode?: string | null,
  options?: HomeHeroEstimateOptions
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

  const validExclusiveAreaM2 =
    typeof options?.exclusiveAreaM2 === 'number' &&
    Number.isFinite(options.exclusiveAreaM2) &&
    options.exclusiveAreaM2 > 0
      ? options.exclusiveAreaM2
      : null;
  const isOver85m2 =
    validExclusiveAreaM2 !== null
      ? validExclusiveAreaM2 > 85
      : options?.isOver85m2 === true;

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
    isOver85m2,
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
  const nonBrokerageOtherItems = extraItems
    .filter(item => item.category !== 'public' && item.id !== 'brokerage-fee')
    .map(toCostItem);
  const taxesTotal = sumAmounts(taxItems);

  const brokerageFee = amountOf('brokerage-fee');
  const nationalHousingBond = amountOf('national-housing-bond');
  const otherCostsTotal = sumAmounts(otherItems);
  const nonBrokerageOtherCostsTotal = sumAmounts(nonBrokerageOtherItems);

  return {
    salePrice: normalizedSalePrice,
    standardPrice,
    assumptionLabel: buildAssumptionLabel({
      exclusiveAreaM2: validExclusiveAreaM2,
      isOver85m2,
    }),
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
    nonBrokerageOtherItems,
    nonBrokerageOtherCostsTotal,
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
