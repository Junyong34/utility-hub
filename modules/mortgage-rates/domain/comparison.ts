import type {
  BankDisclosedRate,
  BankDisclosureTable,
  MortgageRateType,
  RepaymentType,
} from './contract.ts';

const GRID_STEP = 0.5;

/** 여러 범위 막대가 함께 쓰는 금리 축(연 %) */
export interface RateAxis {
  min: number;
  max: number;
  ticks: number[];
}

export interface RateRange {
  minRate: number;
  maxRate: number;
}

export interface BankRateComparisonRow {
  bankCode: string;
  bankName: string;
  /** 해당 조건을 공시하지 않으면 null */
  rates: Record<
    RepaymentType,
    Record<MortgageRateType, BankDisclosedRate | null>
  >;
}

/** 모든 범위를 담는 가장 좁은 0.5%p 단위 축. 범위가 없으면 null */
export function buildRateAxis(ranges: readonly RateRange[]): RateAxis | null {
  if (ranges.length === 0) return null;

  const first = Math.floor(
    Math.min(...ranges.map(range => range.minRate)) / GRID_STEP
  );
  const last = Math.max(
    first + 1,
    Math.ceil(Math.max(...ranges.map(range => range.maxRate)) / GRID_STEP)
  );

  return {
    min: first * GRID_STEP,
    max: last * GRID_STEP,
    ticks: Array.from(
      { length: last - first + 1 },
      (_, index) => (first + index) * GRID_STEP
    ),
  };
}

/** 축 위 위치(0~100) */
export function toAxisPercent(rate: number, axis: RateAxis): number {
  return ((rate - axis.min) / (axis.max - axis.min)) * 100;
}

/** 은행마다 한 행. 표의 은행 순서를 그대로 따르고 금리순으로 바꾸지 않는다. */
export function groupRatesByBank({
  rows,
}: BankDisclosureTable): BankRateComparisonRow[] {
  const banks = new Map<string, BankRateComparisonRow>();

  for (const row of rows) {
    const bank = banks.get(row.bankCode) ?? {
      bankCode: row.bankCode,
      bankName: row.bankName,
      rates: {
        installment: { fixed: null, variable: null },
        bullet: { fixed: null, variable: null },
      },
    };
    bank.rates[row.repaymentType][row.rateType] = row;
    banks.set(row.bankCode, bank);
  }

  return [...banks.values()];
}

/** 여러 공시를 아우르는 전체 범위. 공시가 없으면 null */
export function combineRateRanges(
  ranges: readonly RateRange[]
): RateRange | null {
  return ranges.length === 0
    ? null
    : {
        minRate: Math.min(...ranges.map(range => range.minRate)),
        maxRate: Math.max(...ranges.map(range => range.maxRate)),
      };
}
