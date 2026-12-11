/**
 * nuqs 파서 정의
 */

import {
  createParser,
  parseAsFloat,
  parseAsInteger,
  parseAsBoolean,
} from 'nuqs';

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

// 실무 비용 프리셋
export const brokerageFeePresetParser = createParser({
  parse: (value: string) => {
    if (value === 'auto' || value === 'manual') return value;
    return 'auto';
  },
  serialize: String,
}).withDefault('auto' as 'auto' | 'manual');

export const lawyerFeePresetParser = createParser({
  parse: (value: string) => {
    if (value === 'auto' || value === 'manual') return value;
    return 'auto';
  },
  serialize: String,
}).withDefault('auto' as 'auto' | 'manual');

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
