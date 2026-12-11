export const CONVERSION_MODES = ['to-rent', 'to-jeonse', 'adjust'] as const;
export type ConversionMode = (typeof CONVERSION_MODES)[number];

export const DEPOSIT_CHANGES = ['up', 'down'] as const;
export type DepositChange = (typeof DEPOSIT_CHANGES)[number];

/** 금액은 원, 비어 있는 입력은 null. */
export type RentConversionInput = { ratePercent: number | null } & (
  | { mode: 'to-rent'; jeonse: number | null; keep: number | null }
  | { mode: 'to-jeonse'; deposit: number | null; rent: number | null }
  | {
      mode: 'adjust';
      deposit: number | null;
      rent: number | null;
      change: DepositChange;
      amount: number | null;
    }
);

export type RentConversionField =
  | 'jeonse'
  | 'keep'
  | 'rent'
  | 'amount'
  | 'rate';

/**
 * 법정 상한은 보증금을 월세로 바꿀 때만 정해져 있어서
 * 월세를 보증금으로 바꾸는 방향은 판정하지 않는다.
 */
export type CapJudgement =
  | { status: 'within' }
  | { status: 'over'; rentAtCap: number }
  | { status: 'not-applicable' };

export interface RentConversionSuccess {
  status: 'ok';
  mode: ConversionMode;
  ratePercent: number;
  /** 월세 또는 보증금으로 바꾼 보증금 크기 */
  convertedAmount: number;
  depositAfter: number;
  rentBefore: number;
  rentAfter: number;
  /** 증액분이 월세를 0원으로 만들고도 남을 때, 월세가 0원이 되는 증액 */
  rentFreeIncrease: number | null;
  cap: CapJudgement;
}

export interface RentConversionInvalid {
  status: 'invalid';
  field: RentConversionField;
  message: string;
}

export type RentConversionResult =
  | RentConversionSuccess
  | RentConversionInvalid;

// 전환율을 0.01%p 단위 정수로 바꿔 계산해 소수 오차를 피한다.
const MONTHS_TIMES_RATE_SCALE = 12 * 100 * 100;

function toRateUnits(ratePercent: number): number {
  return Math.round(ratePercent * 100);
}

/** 상한을 넘지 않도록 1원 미만은 버린다. */
function depositToMonthlyRent(deposit: number, ratePercent: number): number {
  return Math.floor(
    (deposit * toRateUnits(ratePercent)) / MONTHS_TIMES_RATE_SCALE
  );
}

function monthlyRentToDeposit(rent: number, ratePercent: number): number {
  return (rent * MONTHS_TIMES_RATE_SCALE) / toRateUnits(ratePercent);
}

function invalid(
  field: RentConversionField,
  message: string
): RentConversionInvalid {
  return { status: 'invalid', field, message };
}

function judgeCap(
  convertedDeposit: number,
  rentBefore: number,
  ratePercent: number,
  capPercent: number
): CapJudgement {
  if (ratePercent <= capPercent) {
    return { status: 'within' };
  }
  return {
    status: 'over',
    rentAtCap: rentBefore + depositToMonthlyRent(convertedDeposit, capPercent),
  };
}

export function calculateRentConversion(
  input: RentConversionInput,
  capPercent: number
): RentConversionResult {
  const { ratePercent } = input;
  if (ratePercent === null) {
    return invalid('rate', '전환율을 입력해 주세요.');
  }
  if (ratePercent <= 0) {
    return invalid('rate', '전환율은 0%보다 커야 해요.');
  }
  if (ratePercent > 100) {
    return invalid('rate', '전환율은 100% 이하로 입력해 주세요.');
  }

  if (input.mode === 'to-rent') {
    const jeonse = input.jeonse ?? 0;
    const keep = input.keep ?? 0;
    if (jeonse <= 0) {
      return invalid('jeonse', '전세 보증금을 입력해 주세요.');
    }
    if (keep >= jeonse) {
      return invalid('keep', '남길 보증금은 전세 보증금보다 작아야 해요.');
    }
    const convertedAmount = jeonse - keep;
    return {
      status: 'ok',
      mode: input.mode,
      ratePercent,
      convertedAmount,
      depositAfter: keep,
      rentBefore: 0,
      rentAfter: depositToMonthlyRent(convertedAmount, ratePercent),
      rentFreeIncrease: null,
      cap: judgeCap(convertedAmount, 0, ratePercent, capPercent),
    };
  }

  const deposit = input.deposit ?? 0;
  const rent = input.rent ?? 0;

  if (input.mode === 'to-jeonse') {
    if (rent <= 0) {
      return invalid('rent', '월세를 입력해 주세요.');
    }
    const convertedAmount = Math.round(monthlyRentToDeposit(rent, ratePercent));
    return {
      status: 'ok',
      mode: input.mode,
      ratePercent,
      convertedAmount,
      depositAfter: deposit + convertedAmount,
      rentBefore: rent,
      rentAfter: 0,
      rentFreeIncrease: null,
      cap: { status: 'not-applicable' },
    };
  }

  const amount = input.amount ?? 0;
  if (input.change === 'up' && rent <= 0) {
    return invalid('rent', '줄일 월세를 입력해 주세요.');
  }
  if (amount <= 0) {
    return invalid('amount', '바꿀 보증금을 입력해 주세요.');
  }

  const rentDifference = depositToMonthlyRent(amount, ratePercent);

  if (input.change === 'down') {
    if (amount > deposit) {
      return invalid('amount', '지금 보증금보다 많이 내릴 수 없어요.');
    }
    return {
      status: 'ok',
      mode: input.mode,
      ratePercent,
      convertedAmount: amount,
      depositAfter: deposit - amount,
      rentBefore: rent,
      rentAfter: rent + rentDifference,
      rentFreeIncrease: null,
      cap: judgeCap(amount, rent, ratePercent, capPercent),
    };
  }

  const rentFreeIncrease = Math.ceil(monthlyRentToDeposit(rent, ratePercent));
  return {
    status: 'ok',
    mode: input.mode,
    ratePercent,
    convertedAmount: amount,
    depositAfter: deposit + amount,
    rentBefore: rent,
    rentAfter: Math.max(0, rent - rentDifference),
    rentFreeIncrease: amount > rentFreeIncrease ? rentFreeIncrease : null,
    cap: { status: 'not-applicable' },
  };
}
