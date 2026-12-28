/**
 * nuqs 파서 정의
 */

import {
  createParser,
  parseAsFloat,
  parseAsInteger,
  parseAsBoolean,
} from 'nuqs';
import { resolveHousingRegion } from '../../../../housing-region/public.ts';
import {
  DEFAULT_NATIONAL_HOUSING_BOND_DISCOUNT_RATE_PERCENT,
  type ContractStampTaxShareMode,
} from '../../public.ts';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

// 기본 정보
export const purchaseTypeParser = createParser<'resale' | 'presale'>({
  parse: (value: string) => {
    if (value === 'presale' || value === 'resale') return value;
    return 'resale';
  },
  serialize: String,
}).withDefault('resale');
export const salePriceParser = parseAsInteger.withDefault(0);
export const balconyExtensionFeeParser = parseAsInteger.withDefault(0);
export const optionFeeParser = parseAsInteger.withDefault(0);
export const loanAmountParser = parseAsInteger.withDefault(0);
export const currentCashParser = parseAsInteger.withDefault(0);
export const downPaymentRatioParser = parseAsFloat.withDefault(10);
export const hasDefenseFundParser = parseAsBoolean.withDefault(false);
export const hasDownPaymentPaidParser = parseAsBoolean.withDefault(false);
export const paidDownPaymentParser = parseAsInteger.withDefault(0);
export const paidOptionAmountParser = parseAsInteger.withDefault(0);
export const paidInterimPaymentsParser = createParser<number[]>({
  parse: (value: string) => {
    if (value.trim() === '') return [];
    return value
      .split(',')
      .slice(0, 12)
      .map(part => {
        const parsed = Number.parseInt(part.trim(), 10);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
      });
  },
  serialize: (values: number[]) =>
    values.map(value => Math.max(0, Math.floor(value))).join(','),
  eq: (a: number[], b: number[]) =>
    a.length === b.length && a.every((value, index) => value === b[index]),
}).withDefault([]);

// 세금/규제 정보
export const isAdjustedAreaParser = parseAsBoolean.withDefault(false);
/**
 * 예전 링크의 `houseCount`. 이전 계산은 0·1을 같은 1주택 세율로, 2를 취득 후 2주택으로 다뤄
 * 사실상 '취득 후 주택 수'였다. 새 링크는 `ownedHouseCount`(현재 보유 주택 수)를 쓴다.
 */
export const houseCountParser = parseAsInteger.withDefault(0);
export const ownedHouseCountParser = parseAsInteger;
export const isHeavyTaxExcludedParser = parseAsBoolean.withDefault(false);

/**
 * 현재 보유 주택 수. 새 query가 있으면 그대로 쓰고, 예전 `houseCount`만 있으면
 * 이전과 같은 세율이 나오도록 1을 뺀다.
 */
export function resolveOwnedHouseCount({
  ownedHouseCount,
  houseCount,
}: {
  ownedHouseCount: number | null;
  houseCount: number;
}): number {
  if (ownedHouseCount !== null) return Math.max(0, ownedHouseCount);
  return Math.max(0, houseCount - 1);
}
export const isOver85m2Parser = parseAsBoolean.withDefault(false);
export const isFirstTimeParser = parseAsBoolean.withDefault(false);
export const acquisitionTaxReliefTypeParser = createParser<
  'none' | 'first-time' | 'newborn' | 'manual'
>({
  parse: (value: string) => {
    if (
      value === 'none' ||
      value === 'first-time' ||
      value === 'newborn' ||
      value === 'manual'
    ) {
      return value;
    }
    return null;
  },
  serialize: String,
});
export const manualAcquisitionTaxReliefParser = parseAsInteger.withDefault(0);
export const isTempTwoHouseParser = parseAsBoolean.withDefault(false);
export const standardPriceParser = parseAsInteger.withDefault(0);
export const regionCodeParser = createParser<string>({
  parse: (value: string) => (resolveHousingRegion(value) ? value : null),
  serialize: String,
});
export const regionalTypeParser = createParser({
  parse: (value: string) => {
    if (
      value === 'seoul' ||
      value === 'overconcentration' ||
      value === 'metro' ||
      value === 'other'
    )
      return value;
    return 'seoul';
  },
  serialize: String,
}).withDefault('seoul' as 'seoul' | 'overconcentration' | 'metro' | 'other');
export const acquisitionDateParser = createParser<string>({
  parse: (value: string) => (isValidIsoDate(value) ? value : null),
  serialize: String,
});
export const registrationDateParser = createParser<string>({
  parse: (value: string) => (isValidIsoDate(value) ? value : null),
  serialize: String,
});

// 실무 비용 프리셋
export const brokerageFeePresetParser = createParser({
  parse: (value: string) => {
    if (value === 'auto' || value === 'manual') return value;
    return 'auto';
  },
  serialize: String,
}).withDefault('auto' as 'auto' | 'manual');

export const includeBrokerageVatParser = createParser<boolean>({
  parse: (value: string) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return null;
  },
  serialize: String,
}).withDefault(true);

export const lawyerFeePresetParser = createParser({
  parse: (value: string) => {
    if (value === 'auto' || value === 'manual') return value;
    return 'auto';
  },
  serialize: String,
}).withDefault('auto' as 'auto' | 'manual');

export const contractStampTaxShareParser =
  createParser<ContractStampTaxShareMode>({
    parse: (value: string) => {
      if (value === 'full' || value === 'half') return value;
      return 'full';
    },
    serialize: String,
  }).withDefault('full');

export const bondDiscountRateParser = createParser<number>({
  parse: (value: string) => {
    const parsed = Number.parseFloat(value);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 50) return null;
    return Math.round(parsed * 10) / 10;
  },
  serialize: (value: number) => String(value),
}).withDefault(DEFAULT_NATIONAL_HOUSING_BOND_DISCOUNT_RATE_PERCENT);

export const cleaningFeePresetParser = createParser({
  parse: (value: string) => {
    if (['none', 'basic', 'premium', 'manual'].includes(value)) return value;
    return 'none';
  },
  serialize: String,
}).withDefault('none' as 'none' | 'basic' | 'premium' | 'manual');

export const movingFeePresetParser = createParser({
  parse: (value: string) => {
    if (['small', 'medium', 'large', 'manual'].includes(value)) return value;
    return 'small';
  },
  serialize: String,
}).withDefault('small' as 'small' | 'medium' | 'large' | 'manual');

export const interiorFeePresetParser = createParser({
  parse: (value: string) => {
    if (['none', 'basic', 'standard', 'premium', 'manual'].includes(value))
      return value;
    return 'none';
  },
  serialize: String,
}).withDefault('none' as 'none' | 'basic' | 'standard' | 'premium' | 'manual');

// 직접 입력값 (nullable)
export const manualAcquisitionTaxParser = parseAsInteger;
export const manualLocalEducationTaxParser = parseAsInteger;
export const manualRuralSpecialTaxParser = parseAsInteger;
export const manualRegistrationTaxParser = parseAsInteger;
export const manualNationalHousingBondParser = parseAsInteger;
export const manualBrokerageFeeParser = parseAsInteger;
export const manualLawyerFeeParser = parseAsInteger;
export const manualManagementDepositParser = parseAsInteger;
export const manualCleaningFeeParser = parseAsInteger;
export const manualMovingFeeParser = parseAsInteger;
export const manualInteriorFeeParser = parseAsInteger;
export const manualDefenseFundAmountParser = parseAsInteger;

// 고급 옵션
export const contingencyRatioParser = parseAsFloat.withDefault(5);

export const SENSITIVE_FUNDS_QUERY_KEYS = [
  'salePrice',
  'balconyExtensionFee',
  'optionFee',
  'loanAmount',
  'currentCash',
  'paidDownPayment',
  'paidOptionAmount',
  'paidInterimPayments',
  'standardPrice',
  'manualAcquisitionTax',
  'manualLocalEducationTax',
  'manualRuralSpecialTax',
  'manualRegistrationTax',
  'manualNationalHousingBond',
  'manualBrokerageFee',
  'manualLawyerFee',
  'manualManagementDeposit',
  'manualCleaningFee',
  'manualMovingFee',
  'manualInteriorFee',
  'manualDefenseFundAmount',
  'manualAcquisitionTaxRelief',
] as const;

export type SensitiveFundsQueryKey =
  (typeof SENSITIVE_FUNDS_QUERY_KEYS)[number];

export const NON_SENSITIVE_FUNDS_QUERY_PARSERS = {
  purchaseType: purchaseTypeParser,
  downPaymentRatio: downPaymentRatioParser,
  hasDefenseFund: hasDefenseFundParser,
  hasDownPaymentPaid: hasDownPaymentPaidParser,
  isAdjustedArea: isAdjustedAreaParser,
  houseCount: houseCountParser,
  ownedHouseCount: ownedHouseCountParser,
  isHeavyTaxExcluded: isHeavyTaxExcludedParser,
  isOver85m2: isOver85m2Parser,
  isFirstTime: isFirstTimeParser,
  acquisitionTaxReliefType: acquisitionTaxReliefTypeParser,
  isTempTwoHouse: isTempTwoHouseParser,
  regionCode: regionCodeParser,
  regionalType: regionalTypeParser,
  acquisitionDate: acquisitionDateParser,
  registrationDate: registrationDateParser,
  brokerageFeePreset: brokerageFeePresetParser,
  includeBrokerageVat: includeBrokerageVatParser,
  lawyerFeePreset: lawyerFeePresetParser,
  contractStampTaxShare: contractStampTaxShareParser,
  bondDiscountRate: bondDiscountRateParser,
  cleaningFeePreset: cleaningFeePresetParser,
  movingFeePreset: movingFeePresetParser,
  interiorFeePreset: interiorFeePresetParser,
  contingencyRatio: contingencyRatioParser,
} as const;

export const SENSITIVE_FUNDS_QUERY_PARSERS = {
  salePrice: salePriceParser,
  balconyExtensionFee: balconyExtensionFeeParser,
  optionFee: optionFeeParser,
  loanAmount: loanAmountParser,
  currentCash: currentCashParser,
  paidDownPayment: paidDownPaymentParser,
  paidOptionAmount: paidOptionAmountParser,
  paidInterimPayments: paidInterimPaymentsParser,
  standardPrice: standardPriceParser,
  manualAcquisitionTax: manualAcquisitionTaxParser,
  manualLocalEducationTax: manualLocalEducationTaxParser,
  manualRuralSpecialTax: manualRuralSpecialTaxParser,
  manualRegistrationTax: manualRegistrationTaxParser,
  manualNationalHousingBond: manualNationalHousingBondParser,
  manualBrokerageFee: manualBrokerageFeeParser,
  manualLawyerFee: manualLawyerFeeParser,
  manualManagementDeposit: manualManagementDepositParser,
  manualCleaningFee: manualCleaningFeeParser,
  manualMovingFee: manualMovingFeeParser,
  manualInteriorFee: manualInteriorFeeParser,
  manualDefenseFundAmount: manualDefenseFundAmountParser,
  manualAcquisitionTaxRelief: manualAcquisitionTaxReliefParser,
} as const;

export const ALL_FUNDS_QUERY_PARSERS = {
  ...NON_SENSITIVE_FUNDS_QUERY_PARSERS,
  ...SENSITIVE_FUNDS_QUERY_PARSERS,
} as const;

export interface HomeBuyingPersonalAmountsState {
  paidBeforeLandPermit?: boolean;
  permitDates?: {
    acquisitionDate: string | null;
    registrationDate: string | null;
  };
  salePrice: number;
  balconyExtensionFee: number;
  optionFee: number;
  loanAmount: number;
  currentCash: number;
  /** 보유 현금을 직접 입력했는지. 0원과 미입력을 구분한다. */
  isCurrentCashEntered?: boolean;
  paidDownPayment: number;
  paidOptionAmount: number;
  paidInterimPayments: number[];
  standardPrice: number;
  manualAcquisitionTax: number | null;
  manualLocalEducationTax: number | null;
  manualRuralSpecialTax: number | null;
  manualRegistrationTax: number | null;
  manualNationalHousingBond: number | null;
  manualBrokerageFee: number | null;
  manualLawyerFee: number | null;
  manualManagementDeposit: number | null;
  manualCleaningFee: number | null;
  manualMovingFee: number | null;
  manualInteriorFee: number | null;
  manualDefenseFundAmount: number | null;
  manualAcquisitionTaxRelief: number;
}

export const DEFAULT_PERSONAL_AMOUNTS_STATE: HomeBuyingPersonalAmountsState = {
  salePrice: 0,
  balconyExtensionFee: 0,
  optionFee: 0,
  loanAmount: 0,
  currentCash: 0,
  paidDownPayment: 0,
  paidOptionAmount: 0,
  paidInterimPayments: [],
  standardPrice: 0,
  manualAcquisitionTax: null,
  manualLocalEducationTax: null,
  manualRuralSpecialTax: null,
  manualRegistrationTax: null,
  manualNationalHousingBond: null,
  manualBrokerageFee: null,
  manualLawyerFee: null,
  manualManagementDeposit: null,
  manualCleaningFee: null,
  manualMovingFee: null,
  manualInteriorFee: null,
  manualDefenseFundAmount: null,
  manualAcquisitionTaxRelief: 0,
};

export type HomeBuyingCalculatorState = {
  [K in keyof typeof ALL_FUNDS_QUERY_PARSERS]: ReturnType<
    (typeof ALL_FUNDS_QUERY_PARSERS)[K]['parseServerSide']
  >;
} & Pick<
  HomeBuyingPersonalAmountsState,
  'paidBeforeLandPermit' | 'isCurrentCashEntered'
>;

export function parseSensitiveFundsFromSearchParams(
  searchParams: URLSearchParams
): {
  patch: Partial<HomeBuyingPersonalAmountsState>;
  hasSensitiveParams: boolean;
} {
  const patch: Partial<HomeBuyingPersonalAmountsState> = {};
  let hasSensitiveParams = false;

  for (const key of SENSITIVE_FUNDS_QUERY_KEYS) {
    if (!searchParams.has(key)) continue;
    hasSensitiveParams = true;
    const raw = searchParams.get(key);
    const parser = SENSITIVE_FUNDS_QUERY_PARSERS[key];
    (patch as Record<string, unknown>)[key] = parser.parseServerSide(
      raw ?? undefined
    );
  }

  if (searchParams.has('currentCash')) patch.isCurrentCashEntered = true;

  return { patch, hasSensitiveParams };
}

const NON_NEGATIVE_NUMBER_PERSONAL_KEYS = [
  'salePrice',
  'balconyExtensionFee',
  'optionFee',
  'loanAmount',
  'currentCash',
  'paidDownPayment',
  'paidOptionAmount',
  'standardPrice',
  'manualAcquisitionTaxRelief',
] as const;

const NULLABLE_NUMBER_PERSONAL_KEYS = [
  'manualAcquisitionTax',
  'manualLocalEducationTax',
  'manualRuralSpecialTax',
  'manualRegistrationTax',
  'manualNationalHousingBond',
  'manualBrokerageFee',
  'manualLawyerFee',
  'manualManagementDeposit',
  'manualCleaningFee',
  'manualMovingFee',
  'manualInteriorFee',
  'manualDefenseFundAmount',
] as const;

export function parsePersonalAmountsDraft(
  raw: string
): HomeBuyingPersonalAmountsState | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return null;
    }

    const record = parsed as Record<string, unknown>;
    if ('version' in record && record.version !== 1) {
      return null;
    }

    const candidate =
      record.version === 1
        ? typeof record.value === 'object' &&
          record.value !== null &&
          !Array.isArray(record.value)
          ? (record.value as Record<string, unknown>)
          : null
        : record;

    if (!candidate) {
      return null;
    }

    const next: HomeBuyingPersonalAmountsState = {
      ...DEFAULT_PERSONAL_AMOUNTS_STATE,
      paidInterimPayments: [],
    };

    for (const key of NON_NEGATIVE_NUMBER_PERSONAL_KEYS) {
      const value = candidate[key];
      if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
        next[key] = Math.floor(value);
      }
    }

    for (const key of NULLABLE_NUMBER_PERSONAL_KEYS) {
      const value = candidate[key];
      if (value === null) {
        next[key] = null;
      } else if (
        typeof value === 'number' &&
        Number.isFinite(value) &&
        value >= 0
      ) {
        next[key] = Math.floor(value);
      }
    }

    if (typeof candidate.isCurrentCashEntered === 'boolean') {
      next.isCurrentCashEntered = candidate.isCurrentCashEntered;
    }

    if (typeof candidate.paidBeforeLandPermit === 'boolean') {
      next.paidBeforeLandPermit = candidate.paidBeforeLandPermit;
    }
    if (
      next.paidBeforeLandPermit &&
      candidate.permitDates &&
      typeof candidate.permitDates === 'object'
    ) {
      const dates = candidate.permitDates as Record<string, unknown>;
      next.permitDates = {
        acquisitionDate:
          typeof dates.acquisitionDate === 'string'
            ? acquisitionDateParser.parseServerSide(dates.acquisitionDate)
            : null,
        registrationDate:
          typeof dates.registrationDate === 'string'
            ? registrationDateParser.parseServerSide(dates.registrationDate)
            : null,
      };
    }

    if (Array.isArray(candidate.paidInterimPayments)) {
      next.paidInterimPayments = candidate.paidInterimPayments
        .slice(0, 12)
        .map(item =>
          typeof item === 'number' && Number.isFinite(item) && item > 0
            ? Math.floor(item)
            : 0
        );
    }

    return next;
  } catch {
    return null;
  }
}

const DEFAULT_SHARE_BASE_URL = '/tools/home-buying-funds-calculator';
const PLACEHOLDER_SHARE_ORIGIN = 'https://zento.invalid';

function isDefaultParserValue(
  parser: (typeof ALL_FUNDS_QUERY_PARSERS)[keyof typeof ALL_FUNDS_QUERY_PARSERS],
  value: unknown
): boolean {
  if (value === null || value === undefined) {
    return true;
  }
  const defaultValue = (parser as { defaultValue?: unknown }).defaultValue;
  if (defaultValue === undefined) {
    return false;
  }
  if (typeof parser.eq === 'function') {
    return (parser.eq as (a: unknown, b: unknown) => boolean)(
      value,
      defaultValue
    );
  }
  return value === defaultValue;
}

export const DEFAULT_NON_SENSITIVE_FUNDS_STATE = {
  purchaseType: 'resale' as 'resale' | 'presale',
  downPaymentRatio: 10,
  hasDefenseFund: false,
  hasDownPaymentPaid: false,
  isAdjustedArea: false,
  houseCount: 0,
  ownedHouseCount: null as number | null,
  isHeavyTaxExcluded: false,
  isOver85m2: false,
  isFirstTime: false,
  acquisitionTaxReliefType: null as
    | 'none'
    | 'first-time'
    | 'newborn'
    | 'manual'
    | null,
  isTempTwoHouse: false,
  regionCode: null as string | null,
  regionalType: 'seoul' as 'seoul' | 'overconcentration' | 'metro' | 'other',
  acquisitionDate: null as string | null,
  registrationDate: null as string | null,
  brokerageFeePreset: 'auto' as 'auto' | 'manual',
  includeBrokerageVat: true,
  lawyerFeePreset: 'auto' as 'auto' | 'manual',
  contractStampTaxShare: 'full' as ContractStampTaxShareMode,
  bondDiscountRate: DEFAULT_NATIONAL_HOUSING_BOND_DISCOUNT_RATE_PERCENT,
  cleaningFeePreset: 'none' as 'none' | 'basic' | 'premium' | 'manual',
  movingFeePreset: 'small' as 'small' | 'medium' | 'large' | 'manual',
  interiorFeePreset: 'none' as
    | 'none'
    | 'basic'
    | 'standard'
    | 'premium'
    | 'manual',
  contingencyRatio: 5,
};

export function parseNonSensitiveFundsFromSearchParams(
  searchParams: URLSearchParams
): Partial<
  Omit<HomeBuyingCalculatorState, keyof HomeBuyingPersonalAmountsState>
> {
  const patch: Record<string, unknown> = {};

  for (const [key, parser] of Object.entries(
    NON_SENSITIVE_FUNDS_QUERY_PARSERS
  )) {
    if (!searchParams.has(key)) continue;
    const raw = searchParams.get(key);
    patch[key] = parser.parseServerSide(raw ?? undefined);
  }

  return patch as Partial<
    Omit<HomeBuyingCalculatorState, keyof HomeBuyingPersonalAmountsState>
  >;
}

export function buildHomeBuyingShareUrl(
  state: Partial<HomeBuyingCalculatorState>,
  baseUrl: string = DEFAULT_SHARE_BASE_URL
): string {
  const isRelative = baseUrl.startsWith('/') && !baseUrl.startsWith('//');
  const url = isRelative
    ? new URL(baseUrl, PLACEHOLDER_SHARE_ORIGIN)
    : new URL(baseUrl);

  url.search = '';

  for (const [key, parser] of Object.entries(ALL_FUNDS_QUERY_PARSERS)) {
    if (
      state.paidBeforeLandPermit &&
      (key === 'acquisitionDate' || key === 'registrationDate')
    ) {
      continue;
    }
    const value = (state as Record<string, unknown>)[key];
    // 직접 입력한 보유 현금 0원은 미입력과 다르므로 주소에 남긴다.
    const isExplicitZeroCash =
      key === 'currentCash' && value === 0 && state.isCurrentCashEntered;
    if (!isExplicitZeroCash && isDefaultParserValue(parser, value)) {
      continue;
    }
    const serialized = (parser.serialize as (v: unknown) => string)(value);
    url.searchParams.set(key, serialized);
  }

  url.searchParams.set('share', '1');

  return isRelative
    ? `${url.pathname}${url.search}${url.hash}`
    : url.toString();
}
