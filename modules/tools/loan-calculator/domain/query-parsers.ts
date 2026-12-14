// nuqs/server는 React hook 없이 동일한 순수 parser builder만 제공합니다.
// eslint-disable-next-line no-restricted-imports
import {
  parseAsInteger,
  parseAsFloat,
  parseAsStringLiteral,
  parseAsIsoDateTime,
} from 'nuqs/server';
import type { RepaymentMethod } from './loan-calculation.ts';

/**
 * 대출 계산기 URL 쿼리 파서
 *
 * @description
 * 대출 원금, 이자율, 상환 기간, 상환 방법 등을 URL에서 파싱합니다.
 *
 * @example
 * /tools/loan-calculator?principal=100000000&rate=3.5&term=30&termMode=year&method=equal-payment
 */
export const LOAN_QUERY_PARSERS = {
  principal: parseAsInteger.withDefault(0),
  rate: parseAsFloat.withDefault(0),
  term: parseAsInteger.withDefault(0),
  termMode: parseAsStringLiteral(['year', 'month'] as const),
  method: parseAsStringLiteral([
    'equal-payment',
    'equal-principal',
    'lump-sum',
  ] as const).withDefault('equal-payment'),
} as const;

/**
 * 중도상환수수료 계산기 URL 쿼리 파서
 *
 * @description
 * 상환 금액, 수수료율, 각종 날짜 등을 URL에서 파싱합니다.
 * Date는 ISO 8601 형식 (YYYY-MM-DD)을 사용합니다.
 *
 * @example
 * /tools/loan-calculator?tab=prepayment-fee&amount=50000000&feeRate=1.5&loanDate=2024-01-01&repaymentDate=2024-06-01&maturityDate=2034-01-01&exemptionYears=3
 */
export const PREPAYMENT_QUERY_PARSERS = {
  amount: parseAsInteger.withDefault(0),
  feeRate: parseAsFloat.withDefault(0),
  loanDate: parseAsIsoDateTime,
  repaymentDate: parseAsIsoDateTime,
  maturityDate: parseAsIsoDateTime,
  exemptionYears: parseAsInteger.withDefault(0),
} as const;

/**
 * 탭 전환 URL 쿼리 파서
 *
 * @description
 * 대출 계산기와 중도상환수수료 계산기 탭 전환을 URL에서 관리합니다.
 */
export const TAB_QUERY_PARSER = {
  tab: parseAsStringLiteral([
    'loan-calculator',
    'prepayment-fee',
  ] as const).withDefault('loan-calculator'),
} as const;

/**
 * 대출 계산기 상태 타입
 */
export type LoanQueryState = {
  principal: number | null;
  rate: number | null;
  term: number | null;
  termMode?: 'year' | 'month';
  method: RepaymentMethod;
};

/**
 * 중도상환 계산기 상태 타입
 */
export type PrepaymentQueryState = {
  amount: number | null;
  feeRate: number | null;
  loanDate: Date | null;
  repaymentDate: Date | null;
  maturityDate: Date | null;
  exemptionYears: number | null;
};

/**
 * 탭 상태 타입
 */
export type TabQueryState = {
  tab: 'loan-calculator' | 'prepayment-fee';
};

export const LOAN_SHARE_QUERY_KEYS = [
  'share',
  'tab',
  'principal',
  'rate',
  'term',
  'termMode',
  'method',
] as const;

export const LOAN_CALCULATOR_PARAM_KEYS = [
  'principal',
  'rate',
  'term',
  'termMode',
  'method',
] as const;

export const PREPAYMENT_SHARE_QUERY_KEYS = [
  'share',
  'tab',
  'amount',
  'feeRate',
  'loanDate',
  'repaymentDate',
  'maturityDate',
  'exemptionYears',
] as const;

export const PREPAYMENT_CALCULATOR_PARAM_KEYS = [
  'amount',
  'feeRate',
  'loanDate',
  'repaymentDate',
  'maturityDate',
  'exemptionYears',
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

export function buildLoanShareUrl(
  originAndPath: string,
  state: {
    principal: number;
    rate: number;
    term: number;
    termMode?: 'year' | 'month' | null;
    method: RepaymentMethod;
  }
): string {
  const { url, isRootRelative } = createShareUrl(originAndPath);
  url.searchParams.set('share', '1');
  url.searchParams.set('tab', 'loan-calculator');

  if (Number.isFinite(state.principal) && state.principal > 0) {
    url.searchParams.set(
      'principal',
      LOAN_QUERY_PARSERS.principal.serialize(Math.round(state.principal))
    );
  }
  if (Number.isFinite(state.rate) && state.rate >= 0) {
    url.searchParams.set(
      'rate',
      LOAN_QUERY_PARSERS.rate.serialize(state.rate)
    );
  }
  if (Number.isFinite(state.term) && state.term > 0) {
    url.searchParams.set(
      'term',
      LOAN_QUERY_PARSERS.term.serialize(Math.round(state.term))
    );
  }
  if (state.termMode === 'year' || state.termMode === 'month') {
    url.searchParams.set(
      'termMode',
      LOAN_QUERY_PARSERS.termMode.serialize(state.termMode)
    );
  }
  url.searchParams.set(
    'method',
    LOAN_QUERY_PARSERS.method.serialize(state.method)
  );

  return isRootRelative
    ? `${url.pathname}${url.search}${url.hash}`
    : url.toString();
}

export function buildPrepaymentShareUrl(
  originAndPath: string,
  state: {
    amount: number;
    feeRate: number;
    loanDate?: Date;
    repaymentDate?: Date;
    maturityDate?: Date;
    exemptionYears: number;
  }
): string {
  const { url, isRootRelative } = createShareUrl(originAndPath);
  url.searchParams.set('share', '1');
  url.searchParams.set('tab', 'prepayment-fee');

  if (Number.isFinite(state.amount) && state.amount > 0) {
    url.searchParams.set(
      'amount',
      PREPAYMENT_QUERY_PARSERS.amount.serialize(Math.round(state.amount))
    );
  }
  if (Number.isFinite(state.feeRate) && state.feeRate >= 0) {
    url.searchParams.set(
      'feeRate',
      PREPAYMENT_QUERY_PARSERS.feeRate.serialize(state.feeRate)
    );
  }
  if (state.loanDate instanceof Date && !Number.isNaN(state.loanDate.getTime())) {
    url.searchParams.set(
      'loanDate',
      PREPAYMENT_QUERY_PARSERS.loanDate.serialize(state.loanDate)
    );
  }
  if (
    state.repaymentDate instanceof Date &&
    !Number.isNaN(state.repaymentDate.getTime())
  ) {
    url.searchParams.set(
      'repaymentDate',
      PREPAYMENT_QUERY_PARSERS.repaymentDate.serialize(state.repaymentDate)
    );
  }
  if (
    state.maturityDate instanceof Date &&
    !Number.isNaN(state.maturityDate.getTime())
  ) {
    url.searchParams.set(
      'maturityDate',
      PREPAYMENT_QUERY_PARSERS.maturityDate.serialize(state.maturityDate)
    );
  }
  if (Number.isFinite(state.exemptionYears) && state.exemptionYears >= 0) {
    url.searchParams.set(
      'exemptionYears',
      PREPAYMENT_QUERY_PARSERS.exemptionYears.serialize(
        Math.round(state.exemptionYears)
      )
    );
  }

  return isRootRelative
    ? `${url.pathname}${url.search}${url.hash}`
    : url.toString();
}
