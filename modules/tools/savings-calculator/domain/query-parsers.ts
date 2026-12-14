// nuqs/server는 React hook 없이 동일한 순수 parser builder만 제공합니다.
// eslint-disable-next-line no-restricted-imports
import {
  parseAsInteger,
  parseAsFloat,
  parseAsStringLiteral,
} from 'nuqs/server';
import type { InterestType, TaxType } from './savings-calculation.ts';

/**
 * 예금 계산기 URL 쿼리 파서
 */
export const DEPOSIT_QUERY_PARSERS = {
  amount: parseAsInteger.withDefault(0),
  period: parseAsInteger.withDefault(0),
  periodMode: parseAsStringLiteral(['year', 'month'] as const),
  rate: parseAsFloat.withDefault(0),
  interestType: parseAsStringLiteral([
    'simple',
    'compound',
  ] as const).withDefault('simple'),
  taxType: parseAsStringLiteral([
    'general',
    'tax-benefit',
    'tax-free',
  ] as const).withDefault('general'),
  customTaxRate: parseAsFloat.withDefault(9.5),
} as const;

/**
 * 적금 계산기 URL 쿼리 파서
 */
export const INSTALLMENT_QUERY_PARSERS = {
  monthly: parseAsInteger.withDefault(0),
  period: parseAsInteger.withDefault(0),
  periodMode: parseAsStringLiteral(['year', 'month'] as const),
  rate: parseAsFloat.withDefault(0),
  interestType: parseAsStringLiteral([
    'simple',
    'compound',
  ] as const).withDefault('simple'),
  taxType: parseAsStringLiteral([
    'general',
    'tax-benefit',
    'tax-free',
  ] as const).withDefault('general'),
  customTaxRate: parseAsFloat.withDefault(9.5),
} as const;

/**
 * 예금 계산기 상태 타입
 */
export type DepositQueryState = {
  amount: number | null;
  period: number | null;
  periodMode?: 'year' | 'month';
  rate: number | null;
  interestType: InterestType;
  taxType: TaxType;
  customTaxRate: number | null;
};

/**
 * 적금 계산기 상태 타입
 */
export type InstallmentQueryState = {
  monthly: number | null;
  period: number | null;
  periodMode?: 'year' | 'month';
  rate: number | null;
  interestType: InterestType;
  taxType: TaxType;
  customTaxRate: number | null;
};

export const DEPOSIT_CALCULATOR_PARAM_KEYS = [
  'amount',
  'period',
  'periodMode',
  'rate',
  'interestType',
  'taxType',
  'customTaxRate',
] as const;

export const INSTALLMENT_CALCULATOR_PARAM_KEYS = [
  'monthly',
  'period',
  'periodMode',
  'rate',
  'interestType',
  'taxType',
  'customTaxRate',
] as const;

export const SAVINGS_SHARE_QUERY_KEYS = [
  'share',
  'tab',
  'amount',
  'monthly',
  'period',
  'periodMode',
  'rate',
  'interestType',
  'taxType',
  'customTaxRate',
] as const;

const RELATIVE_PLACEHOLDER_ORIGIN = 'https://zento.invalid';

function createShareUrl(originAndPath: string): {
  url: URL;
  isRootRelative: boolean;
} {
  const isRootRelative =
    originAndPath.startsWith('/') && !originAndPath.startsWith('//');
  return {
    url: isRootRelative
      ? new URL(originAndPath, RELATIVE_PLACEHOLDER_ORIGIN)
      : new URL(originAndPath),
    isRootRelative,
  };
}

export function buildDepositShareUrl(
  originAndPath: string,
  state: {
    amount: number;
    period: number;
    periodMode?: 'year' | 'month' | null;
    rate: number;
    interestType: InterestType;
    taxType: TaxType;
    customTaxRate: number;
  }
): string {
  const { url, isRootRelative } = createShareUrl(originAndPath);
  url.searchParams.set('share', '1');
  url.searchParams.set('tab', 'deposit');
  if (Number.isFinite(state.amount) && state.amount > 0) {
    url.searchParams.set(
      'amount',
      DEPOSIT_QUERY_PARSERS.amount.serialize(Math.round(state.amount))
    );
  }
  if (Number.isFinite(state.period) && state.period > 0) {
    url.searchParams.set(
      'period',
      DEPOSIT_QUERY_PARSERS.period.serialize(Math.round(state.period))
    );
  }
  if (state.periodMode === 'year' || state.periodMode === 'month') {
    url.searchParams.set(
      'periodMode',
      DEPOSIT_QUERY_PARSERS.periodMode.serialize(state.periodMode)
    );
  }
  if (Number.isFinite(state.rate) && state.rate >= 0) {
    url.searchParams.set(
      'rate',
      DEPOSIT_QUERY_PARSERS.rate.serialize(state.rate)
    );
  }
  url.searchParams.set(
    'interestType',
    DEPOSIT_QUERY_PARSERS.interestType.serialize(state.interestType)
  );
  url.searchParams.set(
    'taxType',
    DEPOSIT_QUERY_PARSERS.taxType.serialize(state.taxType)
  );
  if (Number.isFinite(state.customTaxRate) && state.customTaxRate >= 0) {
    url.searchParams.set(
      'customTaxRate',
      DEPOSIT_QUERY_PARSERS.customTaxRate.serialize(state.customTaxRate)
    );
  }

  return isRootRelative
    ? `${url.pathname}${url.search}${url.hash}`
    : url.toString();
}

export function buildInstallmentShareUrl(
  originAndPath: string,
  state: {
    monthly: number;
    period: number;
    periodMode?: 'year' | 'month' | null;
    rate: number;
    interestType: InterestType;
    taxType: TaxType;
    customTaxRate: number;
  }
): string {
  const { url, isRootRelative } = createShareUrl(originAndPath);
  url.searchParams.set('share', '1');
  url.searchParams.set('tab', 'installment');
  if (Number.isFinite(state.monthly) && state.monthly > 0) {
    url.searchParams.set(
      'monthly',
      INSTALLMENT_QUERY_PARSERS.monthly.serialize(Math.round(state.monthly))
    );
  }
  if (Number.isFinite(state.period) && state.period > 0) {
    url.searchParams.set(
      'period',
      INSTALLMENT_QUERY_PARSERS.period.serialize(Math.round(state.period))
    );
  }
  if (state.periodMode === 'year' || state.periodMode === 'month') {
    url.searchParams.set(
      'periodMode',
      INSTALLMENT_QUERY_PARSERS.periodMode.serialize(state.periodMode)
    );
  }
  if (Number.isFinite(state.rate) && state.rate >= 0) {
    url.searchParams.set(
      'rate',
      INSTALLMENT_QUERY_PARSERS.rate.serialize(state.rate)
    );
  }
  url.searchParams.set(
    'interestType',
    INSTALLMENT_QUERY_PARSERS.interestType.serialize(state.interestType)
  );
  url.searchParams.set(
    'taxType',
    INSTALLMENT_QUERY_PARSERS.taxType.serialize(state.taxType)
  );
  if (Number.isFinite(state.customTaxRate) && state.customTaxRate >= 0) {
    url.searchParams.set(
      'customTaxRate',
      INSTALLMENT_QUERY_PARSERS.customTaxRate.serialize(state.customTaxRate)
    );
  }

  return isRootRelative
    ? `${url.pathname}${url.search}${url.hash}`
    : url.toString();
}
