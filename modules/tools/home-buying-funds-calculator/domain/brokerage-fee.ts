import { BROKERAGE_FEE_RATES } from './presets.ts';

export interface SaleBrokerageFeeInput {
  dealType: 'sale';
  /** 매매가(원) */
  amount: number;
  deposit?: never;
  monthlyRent?: never;
}

export interface JeonseBrokerageFeeInput {
  dealType: 'jeonse';
  /** 전세보증금(원) */
  amount: number;
  deposit?: never;
  monthlyRent?: never;
}

/** 거래금액은 보증금과 월세에서 환산하므로 `amount`를 따로 받지 않는다. */
export interface MonthlyBrokerageFeeInput {
  dealType: 'monthly';
  amount?: never;
  /** 보증금(원) */
  deposit: number;
  /** 월세(원) */
  monthlyRent: number;
}

export type BrokerageFeeInput =
  | SaleBrokerageFeeInput
  | JeonseBrokerageFeeInput
  | MonthlyBrokerageFeeInput;

export interface BrokerageFeeOk {
  status: 'ok';
  /** 중개보수 상한액(원, 부가세 별도) */
  fee: number;
  /** 요율을 곱한 거래금액(원) */
  baseAmount: number;
  /** 상한 요율(천분율) */
  ratePerMille: number;
  /** 한도액(원). 한도가 없는 구간은 null */
  limit: number | null;
}

export interface BrokerageFeeNotImplemented {
  status: 'not-implemented';
  dealType: 'jeonse' | 'monthly';
}

export type BrokerageFeeResult = BrokerageFeeOk | BrokerageFeeNotImplemented;

function calculateSaleBrokerageFee(salePrice: number): BrokerageFeeOk {
  for (const { below, perMille, limit } of BROKERAGE_FEE_RATES) {
    if (salePrice < below) {
      const calculated = Math.floor((salePrice * perMille) / 1000);
      return {
        status: 'ok',
        fee: limit === null ? calculated : Math.min(calculated, limit),
        baseAmount: salePrice,
        ratePerMille: perMille,
        limit,
      };
    }
  }

  // NaN과 Infinity는 어느 구간에도 들지 않는다.
  return {
    status: 'ok',
    fee: 0,
    baseAmount: salePrice,
    ratePerMille: 0,
    limit: null,
  };
}

/**
 * 거래 종류별 중개보수 상한액을 계산한다(부가세 별도).
 * 금액을 검증하지 않으므로 0 이하나 유한하지 않은 값은 호출하는 쪽에서 막는다.
 */
export function calculateBrokerageFee(
  input: SaleBrokerageFeeInput
): BrokerageFeeOk;
export function calculateBrokerageFee(
  input: BrokerageFeeInput
): BrokerageFeeResult;
export function calculateBrokerageFee(
  input: BrokerageFeeInput
): BrokerageFeeResult {
  switch (input.dealType) {
    case 'sale':
      return calculateSaleBrokerageFee(input.amount);
    case 'jeonse':
    case 'monthly':
      return { status: 'not-implemented', dealType: input.dealType };
  }
}
