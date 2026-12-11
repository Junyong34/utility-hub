import { formatCurrencyToKoreanUnits } from '../../../../shared/domain/money-formatting.ts';
import { calculateBrokerageFee } from '../../home-buying-funds-calculator/public.ts';
import { BROKERAGE_FEE_POLICY } from './policies.ts';

export const BROKERAGE_DEAL_TYPES = ['sale', 'jeonse', 'monthly'] as const;
export type BrokerageDealType = (typeof BROKERAGE_DEAL_TYPES)[number];

export const BROKERAGE_TAX_TYPES = [
  'general',
  'simplified',
  'unknown',
] as const;
export type BrokerageTaxType = (typeof BROKERAGE_TAX_TYPES)[number];

export type BrokerageFeeField = 'amount' | 'deposit' | 'monthlyRent';

export type BrokerageSummaryInput =
  | {
      dealType: 'sale' | 'jeonse';
      amount: number | null;
      taxType: BrokerageTaxType;
    }
  | {
      dealType: 'monthly';
      deposit: number | null;
      monthlyRent: number | null;
      taxType: BrokerageTaxType;
    };

export interface MonthlyConversionSummary {
  deposit: number;
  monthlyRent: number;
  firstPass: number;
  multiplier: 70 | 100;
  baseAmount: number;
}

export interface BrokerageSummarySuccess {
  status: 'ok';
  dealType: BrokerageDealType;
  taxType: BrokerageTaxType;
  baseAmount: number;
  ratePerMille: number;
  ratePercent: number;
  limit: number | null;
  fee: number;
  isLimitApplied: boolean;
  vatAmount: number;
  vatMaxAmount: number;
  totalWithVat: number;
  maxTotalWithVat: number;
  monthlyConversion: MonthlyConversionSummary | null;
}

export interface BrokerageSummaryInvalid {
  status: 'invalid';
  field: BrokerageFeeField;
  message: string;
}

export type BrokerageSummaryResult =
  | BrokerageSummarySuccess
  | BrokerageSummaryInvalid;

function invalid(
  field: BrokerageFeeField,
  message: string
): BrokerageSummaryInvalid {
  return { status: 'invalid', field, message };
}

function resolveVatAmounts(fee: number, taxType: BrokerageTaxType) {
  const generalVat = Math.floor(
    (fee * BROKERAGE_FEE_POLICY.generalVatRatePercent) / 100
  );

  switch (taxType) {
    case 'general':
      return {
        vatAmount: generalVat,
        vatMaxAmount: generalVat,
        totalWithVat: fee + generalVat,
        maxTotalWithVat: fee + generalVat,
      };
    case 'simplified':
      return {
        vatAmount: 0,
        vatMaxAmount: 0,
        totalWithVat: fee,
        maxTotalWithVat: fee,
      };
    case 'unknown':
      return {
        vatAmount: 0,
        vatMaxAmount: generalVat,
        totalWithVat: fee,
        maxTotalWithVat: fee + generalVat,
      };
  }
}

export function calculateBrokerageSummary(
  input: BrokerageSummaryInput
): BrokerageSummaryResult {
  if (input.dealType !== 'monthly') {
    const amount = input.amount;
    if (amount === null || !Number.isFinite(amount) || amount <= 0) {
      return invalid(
        'amount',
        input.dealType === 'sale'
          ? '매매가를 입력해 주세요.'
          : '전세 보증금을 입력해 주세요.'
      );
    }

    const core = calculateBrokerageFee({
      dealType: input.dealType,
      amount,
    });
    const rawFee = Math.floor((core.baseAmount * core.ratePerMille) / 1000);
    const vat = resolveVatAmounts(core.fee, input.taxType);

    return {
      status: 'ok',
      dealType: input.dealType,
      taxType: input.taxType,
      baseAmount: core.baseAmount,
      ratePerMille: core.ratePerMille,
      ratePercent: core.ratePerMille / 10,
      limit: core.limit,
      fee: core.fee,
      isLimitApplied: core.limit !== null && rawFee > core.limit,
      ...vat,
      monthlyConversion: null,
    };
  }

  const deposit = input.deposit ?? 0;
  if (!Number.isFinite(deposit) || deposit < 0) {
    return invalid('deposit', '보증금은 0원 이상으로 입력해 주세요.');
  }

  const monthlyRent = input.monthlyRent;
  if (
    monthlyRent === null ||
    !Number.isFinite(monthlyRent) ||
    monthlyRent <= 0
  ) {
    return invalid('monthlyRent', '월세를 입력해 주세요.');
  }

  const firstPass =
    deposit +
    monthlyRent * BROKERAGE_FEE_POLICY.monthlyConversionDefaultMultiplier;
  const multiplier: 70 | 100 =
    firstPass < BROKERAGE_FEE_POLICY.monthlyConversionThreshold
      ? BROKERAGE_FEE_POLICY.monthlyConversionLowMultiplier
      : BROKERAGE_FEE_POLICY.monthlyConversionDefaultMultiplier;

  const core = calculateBrokerageFee({
    dealType: 'monthly',
    deposit,
    monthlyRent,
  });
  const rawFee = Math.floor((core.baseAmount * core.ratePerMille) / 1000);
  const vat = resolveVatAmounts(core.fee, input.taxType);

  return {
    status: 'ok',
    dealType: 'monthly',
    taxType: input.taxType,
    baseAmount: core.baseAmount,
    ratePerMille: core.ratePerMille,
    ratePercent: core.ratePerMille / 10,
    limit: core.limit,
    fee: core.fee,
    isLimitApplied: core.limit !== null && rawFee > core.limit,
    ...vat,
    monthlyConversion: {
      deposit,
      monthlyRent,
      firstPass,
      multiplier,
      baseAmount: core.baseAmount,
    },
  };
}

/** 월세 환산 거래금액 계산 과정을 1줄로 설명한다. */
export function describeMonthlyConversion(
  conversion: MonthlyConversionSummary
): string {
  const won = formatCurrencyToKoreanUnits;

  if (conversion.multiplier === 70) {
    return `보증금 ${won(conversion.deposit)} + (월세 ${won(conversion.monthlyRent)} × 100) = ${won(conversion.firstPass)}이 5,000만원 미만이라 70배를 적용해 환산 거래금액 ${won(conversion.baseAmount)}입니다.`;
  }

  return `보증금 ${won(conversion.deposit)} + (월세 ${won(conversion.monthlyRent)} × 100) = 환산 거래금액 ${won(conversion.baseAmount)}입니다.`;
}

/** 중개보수 상한액 산출 과정을 1줄로 설명한다. */
export function describeBrokerageCalculation(
  result: BrokerageSummarySuccess
): string {
  const won = formatCurrencyToKoreanUnits;
  const rawFee = Math.floor((result.baseAmount * result.ratePerMille) / 1000);

  if (result.isLimitApplied && result.limit !== null) {
    return `${won(result.baseAmount)} × ${result.ratePercent}% = ${won(rawFee)} → 구간 한도 ${won(result.limit)} 적용`;
  }

  return `${won(result.baseAmount)} × ${result.ratePercent}% = ${won(result.fee)}`;
}
