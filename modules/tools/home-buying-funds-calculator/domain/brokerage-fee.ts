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

// 주택 임대차(전세·월세) 중개보수 상한요율 (2026-12-11 확인)
// 근거:
// - 「공인중개사법 시행규칙」 [별표 1] 주택의 중개보수 상한요율(제20조제1항 관련) 제2호 임대차 등
//   https://www.law.go.kr/법령/공인중개사법시행규칙
// - 「서울특별시 주택 중개보수 등에 관한 조례」
//   https://land.seoul.go.kr/land/broker/brokerageCommission.do
// 각 구간은 `below` 미만까지 적용하며, 요율은 천분율(perMille) 기준이다(부가세 별도).
export const RENTAL_BROKERAGE_FEE_RATES = [
  { below: 50_000_000, perMille: 5, limit: 200_000 },
  { below: 100_000_000, perMille: 4, limit: 300_000 },
  { below: 600_000_000, perMille: 3, limit: null },
  { below: 1_200_000_000, perMille: 4, limit: null },
  { below: 1_500_000_000, perMille: 5, limit: null },
  { below: Infinity, perMille: 6, limit: null },
] as const;

const MONTHLY_RENT_CONVERSION_THRESHOLD = 50_000_000;
const MONTHLY_RENT_DEFAULT_MULTIPLIER = 100;
const MONTHLY_RENT_LOW_MULTIPLIER = 70;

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

/** 하위 호환을 위해 남겨 둔 타입. 현재 `calculateBrokerageFee`는 모든 거래 유형에 `BrokerageFeeOk`를 반환한다. */
export interface BrokerageFeeNotImplemented {
  status: 'not-implemented';
  dealType: 'jeonse' | 'monthly';
}

export type BrokerageFeeResult = BrokerageFeeOk | BrokerageFeeNotImplemented;

function calculateTieredBrokerageFee(
  baseAmount: number,
  rates: readonly {
    readonly below: number;
    readonly perMille: number;
    readonly limit: number | null;
  }[]
): BrokerageFeeOk {
  for (const { below, perMille, limit } of rates) {
    if (baseAmount < below) {
      const calculated = Math.floor((baseAmount * perMille) / 1000);
      return {
        status: 'ok',
        fee: limit === null ? calculated : Math.min(calculated, limit),
        baseAmount,
        ratePerMille: perMille,
        limit,
      };
    }
  }

  // NaN과 Infinity는 어느 구간에도 들지 않는다.
  return {
    status: 'ok',
    fee: 0,
    baseAmount,
    ratePerMille: 0,
    limit: null,
  };
}

function resolveMonthlyBaseAmount(
  deposit: number,
  monthlyRent: number
): number {
  const firstPass = deposit + monthlyRent * MONTHLY_RENT_DEFAULT_MULTIPLIER;
  if (!Number.isFinite(firstPass)) {
    return firstPass;
  }
  if (firstPass < MONTHLY_RENT_CONVERSION_THRESHOLD) {
    return deposit + monthlyRent * MONTHLY_RENT_LOW_MULTIPLIER;
  }
  return firstPass;
}

/**
 * 거래 종류별 중개보수 상한액을 계산한다(부가세 별도).
 * 금액을 검증하지 않으므로 0 이하나 유한하지 않은 값은 호출하는 쪽에서 막는다.
 */
export function calculateBrokerageFee(
  input: BrokerageFeeInput
): BrokerageFeeOk {
  switch (input.dealType) {
    case 'sale':
      return calculateTieredBrokerageFee(input.amount, BROKERAGE_FEE_RATES);
    case 'jeonse':
      return calculateTieredBrokerageFee(
        input.amount,
        RENTAL_BROKERAGE_FEE_RATES
      );
    case 'monthly':
      return calculateTieredBrokerageFee(
        resolveMonthlyBaseAmount(input.deposit, input.monthlyRent),
        RENTAL_BROKERAGE_FEE_RATES
      );
  }
}
