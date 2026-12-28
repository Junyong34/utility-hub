import {
  addMonths,
  addYears,
  differenceInMonths,
  isValid,
  parseISO,
} from 'date-fns';
import {
  DEFAULT_NATIONAL_HOUSING_BOND_DISCOUNT_RATE,
  calculateStampTax,
} from '../../home-buying-funds-calculator/public.ts';
import { calculatePrepaymentFee } from '../../loan-calculator/public.ts';

/** 중도상환수수료는 대출일부터 3년까지만 붙는다. https://www.fsc.go.kr/no010101/83833 */
export const FEE_YEARS = 3;
/** 온라인 갈아타기는 대출받은 지 6개월이 지나야 한다. 은행 안내, 2026-12-27 확인. */
export const ONLINE_SWITCHING_MONTHS = 6;
export const COMPARISON_YEARS = { min: 1, max: 10, initial: 5 } as const;
/** 새 대출 비용이 추정값이라 차이가 이보다 작으면 어느 쪽이 적다고 말하지 않는다. */
export const CLOSE_GAP_WON = 500_000;

/** 근거 자료 없이 정한 가정. 화면에서 추정값으로 표시한다. */
const MORTGAGE_CLAIM_RATIO = 1.2;
const CANCELLATION_COST_WON = 50_000;
/** 근저당을 설정할 때 채권최고액의 1%만큼 국민주택채권을 산다. */
const BOND_PURCHASE_RATE = 0.01;

export type RefinanceMethod = 'equal-payment' | 'equal-principal';

export interface RefinanceInput {
  /** 처음 빌린 금액이 아니라 지금 남은 금액 */
  balanceWon: number;
  ratePercent: number;
  method: RefinanceMethod;
  /** YYYY-MM-DD */
  loanDate: string;
  /** 처음 약정한 기간 */
  termYears: number;
  feeRatePercent: number;
  /** 처음 빌린 금액. 수수료 없이 갚는 한도의 기준이다. */
  originalAmountWon: number;
  /** 처음 빌린 금액에서 수수료 없이 갚을 수 있는 비율. 없으면 0 */
  freeRepaymentPercent: number;
  newRatePercent: number;
  switchingCostsWon: number;
  /** 비교를 시작하는 날, YYYY-MM-DD */
  asOf: string;
}

export interface SwitchingCosts {
  stampTaxWon: number;
  housingBondWon: number;
  cancellationWon: number;
  totalWon: number;
}

/** 인지세 절반, 국민주택채권 할인 비용, 기존 근저당 말소비 */
export function estimateSwitchingCosts(balanceWon: number): SwitchingCosts {
  const stampTaxWon = calculateStampTax(balanceWon);
  const housingBondWon = Math.round(
    balanceWon *
      MORTGAGE_CLAIM_RATIO *
      BOND_PURCHASE_RATE *
      DEFAULT_NATIONAL_HOUSING_BOND_DISCOUNT_RATE
  );
  return {
    stampTaxWon,
    housingBondWon,
    cancellationWon: CANCELLATION_COST_WON,
    totalWon: stampTaxWon + housingBondWon + CANCELLATION_COST_WON,
  };
}

export type TimelineStatus =
  | 'ok'
  | 'invalid-date'
  | 'future-loan-date'
  | 'too-little-left';

type LoanPeriod = Pick<RefinanceInput, 'loanDate' | 'termYears' | 'asOf'>;

function readTimeline({ loanDate, termYears, asOf }: LoanPeriod) {
  const start = parseISO(loanDate);
  const today = parseISO(asOf);
  const termMonths = Math.round(termYears * 12);
  return {
    start,
    today,
    termMonths,
    maturity: addMonths(start, termMonths),
    remainingMonths: termMonths - differenceInMonths(today, start),
  };
}

/** 앞으로 `target`이 될 때까지 몇 달이 지나야 하는지. 이미 지났으면 0. */
function monthsUntil(today: Date, target: Date): number {
  let months = 0;
  while (addMonths(today, months) < target) months += 1;
  return months;
}

export function checkLoanTimeline(input: LoanPeriod): TimelineStatus {
  const { start, today, remainingMonths } = readTimeline(input);
  if (!isValid(start) || !isValid(today)) return 'invalid-date';
  if (start > today) return 'future-loan-date';
  return remainingMonths < COMPARISON_YEARS.min * 12 ? 'too-little-left' : 'ok';
}

interface LoanState {
  balance: number;
  monthlyRate: number;
  monthsLeft: number;
}

function getPayment(loan: LoanState, method: RefinanceMethod): number {
  const { balance, monthlyRate, monthsLeft } = loan;
  if (method === 'equal-principal')
    return balance / monthsLeft + balance * monthlyRate;
  return monthlyRate === 0
    ? balance / monthsLeft
    : (balance * monthlyRate) / (1 - (1 + monthlyRate) ** -monthsLeft);
}

/** 한 달 갚고 그달 이자를 돌려준다. 남은 기간으로 다시 나눠도 상환액은 같다. */
function payOneMonth(loan: LoanState, method: RefinanceMethod): number {
  const interest = loan.balance * loan.monthlyRate;
  const principal = getPayment(loan, method) - interest;
  loan.balance = Math.max(0, loan.balance - principal);
  loan.monthsLeft -= 1;
  return interest;
}

const toMonthlyRate = (ratePercent: number) => ratePercent / 100 / 12;

/** 정해진 상환액만 갚아 왔다고 보고 지금 남은 금액에서 처음 빌린 금액을 거꾸로 구한다. */
export function estimateOriginalAmount(
  input: LoanPeriod &
    Pick<RefinanceInput, 'balanceWon' | 'ratePercent' | 'method'>
): number {
  const { termMonths, remainingMonths } = readTimeline(input);
  const monthlyRate = toMonthlyRate(input.ratePercent);
  const ratio =
    input.method === 'equal-principal' || monthlyRate === 0
      ? termMonths / remainingMonths
      : (1 - (1 + monthlyRate) ** -termMonths) /
        (1 - (1 + monthlyRate) ** -remainingMonths);
  return Math.round(input.balanceWon * ratio);
}

/** 전액을 갚을 때도 한도를 뺀다고 본다. 남은 한도는 해마다 다시 차므로 갚는 달과 상관없다. */
function getChargeableWon(input: RefinanceInput, balanceWon: number): number {
  const freeWon = (input.originalAmountWon * input.freeRepaymentPercent) / 100;
  return Math.max(0, balanceWon - freeWon);
}

function feeAfter(
  input: RefinanceInput,
  balanceWon: number,
  month: number
): number {
  const { start, today, maturity } = readTimeline(input);
  return calculatePrepaymentFee(
    getChargeableWon(input, balanceWon),
    input.feeRatePercent,
    start,
    addMonths(today, month),
    maturity,
    FEE_YEARS
  ).prepaymentFee;
}

interface Path {
  /** 그달까지 낸 이자와 갈아타는 비용. 갚은 원금은 넣지 않는다. */
  costs: number[];
  balances: number[];
}

function followPath(
  input: RefinanceInput,
  switchMonth: number | null,
  lastMonth: number
): Path {
  const loan: LoanState = {
    balance: input.balanceWon,
    monthlyRate: toMonthlyRate(input.ratePercent),
    monthsLeft: readTimeline(input).remainingMonths,
  };
  const path: Path = { costs: [], balances: [] };
  let cost = 0;
  for (let month = 0; month <= lastMonth; month += 1) {
    if (month === switchMonth) {
      cost += feeAfter(input, loan.balance, month) + input.switchingCostsWon;
      loan.monthlyRate = toMonthlyRate(input.newRatePercent);
    }
    path.costs.push(cost);
    path.balances.push(loan.balance);
    if (month < lastMonth) cost += payOneMonth(loan, input.method);
  }
  return path;
}

export interface CostMonth {
  month: number;
  keepWon: number;
  nowWon: number;
  /** 기다릴 이유가 없으면 null */
  waitWon: number | null;
}

export interface RefinanceComparison {
  remainingMonths: number;
  /** 비교할 수 있는 가장 긴 기간 */
  maxYears: number;
  /** 수수료가 없어질 때까지 남은 달. 이미 없으면 0 */
  waitMonths: number;
  /** 온라인으로 갈아탈 수 있을 때까지 남은 달. 이미 되면 0 */
  monthsUntilOnlineSwitching: number;
  prepaymentFeeWon: number;
  /** 새 금리가 더 높으면 음수 */
  firstMonthSavingWon: number;
  /** 한 달 기다릴 때 줄어드는 수수료 */
  monthlyFeeDropWon: number;
  /** 이 달부터 지금 갈아탄 비용이 유지보다 계속 적다. 비교 기간 안에 없으면 null */
  recoveryMonth: number | null;
  months: CostMonth[];
}

export function compareRefinance(input: RefinanceInput): RefinanceComparison {
  const { start, today, remainingMonths } = readTimeline(input);
  const maxYears = Math.min(
    COMPARISON_YEARS.max,
    Math.floor(remainingMonths / 12)
  );
  const lastMonth = maxYears * 12;
  const prepaymentFeeWon = feeAfter(input, input.balanceWon, 0);
  const feeFreeIn = monthsUntil(today, addYears(start, FEE_YEARS));
  const waitMonths =
    prepaymentFeeWon > 0 && feeFreeIn < remainingMonths ? feeFreeIn : 0;

  const keep = followPath(input, null, lastMonth).costs;
  const now = followPath(input, 0, lastMonth).costs;
  const wait =
    waitMonths > 0 ? followPath(input, waitMonths, lastMonth).costs : null;

  let recoveryMonth: number | null = null;
  for (let month = lastMonth; month > 0; month -= 1) {
    if (keep[month] - now[month] < 1) break;
    recoveryMonth = month;
  }

  return {
    remainingMonths,
    maxYears,
    waitMonths,
    monthsUntilOnlineSwitching: monthsUntil(
      today,
      addMonths(start, ONLINE_SWITCHING_MONTHS)
    ),
    prepaymentFeeWon,
    firstMonthSavingWon: Math.round(
      input.balanceWon *
        (toMonthlyRate(input.ratePercent) - toMonthlyRate(input.newRatePercent))
    ),
    monthlyFeeDropWon:
      waitMonths > 0
        ? Math.round(
            (getChargeableWon(input, input.balanceWon) * input.feeRatePercent) /
              100 /
              (FEE_YEARS * 12)
          )
        : 0,
    recoveryMonth,
    months: keep.map((keepWon, month) => ({
      month,
      keepWon,
      nowWon: now[month],
      waitWon: wait ? wait[month] : null,
    })),
  };
}

export interface RefinanceChoice {
  kind: 'now' | 'wait' | 'keep';
  costWon: number;
  /** 유지보다 적게 드는 금액. 더 들면 음수 */
  savingWon: number;
}

/** 비용이 적은 순서. 기다리는 달이 지나기 전에는 기다리는 방법이 유지와 같아서 뺀다. */
export function rankChoices(
  comparison: RefinanceComparison,
  month: number
): { choices: RefinanceChoice[]; isClose: boolean } {
  const { keepWon, nowWon, waitWon } = comparison.months[month];
  const costs: [RefinanceChoice['kind'], number][] = [
    ['now', nowWon],
    ['keep', keepWon],
  ];
  if (waitWon !== null && month > comparison.waitMonths)
    costs.push(['wait', waitWon]);
  const choices = costs
    .map(([kind, costWon]) => ({ kind, costWon, savingWon: keepWon - costWon }))
    .sort((a, b) => a.costWon - b.costWon);
  return {
    choices,
    isClose: choices[1].costWon - choices[0].costWon < CLOSE_GAP_WON,
  };
}

/** 그 기간에 지금 갈아탄 비용이 유지를 넘지 않는 가장 높은 새 금리(%, 소수 둘째 자리 버림) */
export function findRateCeiling(
  input: RefinanceInput,
  month: number
): number | null {
  const keepWon = followPath(input, null, month).costs[month];
  const costAt = (newRatePercent: number) =>
    followPath({ ...input, newRatePercent }, 0, month).costs[month];
  if (costAt(0) > keepWon) return null;

  let low = 0;
  let high = input.ratePercent + 1;
  for (let step = 0; step < 50; step += 1) {
    const middle = (low + high) / 2;
    if (costAt(middle) <= keepWon) low = middle;
    else high = middle;
  }
  // 이분 탐색의 오차 때문에 딱 떨어지는 값이 한 칸 내려가지 않게 한다.
  return Math.floor(low * 100 + 1e-6) / 100;
}

/** 그달에 대출을 모두 갚으면 내는 중도상환수수료. 새 대출의 수수료 조건은 지금과 같다고 본다. */
export function getExitFees(
  input: RefinanceInput,
  month: number
): { keepWon: number; nowWon: number } {
  const keep = followPath(input, null, month).balances[month];
  const now = followPath(input, 0, month).balances[month];
  return {
    keepWon: feeAfter(input, keep, month),
    nowWon: feeAfter(
      { ...input, loanDate: input.asOf, originalAmountWon: input.balanceWon },
      now,
      month
    ),
  };
}

export interface TermOption {
  kind: 'keep' | 'same-term' | 'original-term';
  months: number;
  firstPaymentWon: number;
  /** 끝까지 낼 이자와 갈아타는 비용 */
  totalCostWon: number;
}

/** 남은 기간을 그대로 둘 때와 처음 약정한 기간으로 다시 늘릴 때를 비교한다. */
export function compareRepaymentTerms(input: RefinanceInput): TermOption[] {
  const { remainingMonths, termMonths } = readTimeline(input);
  const switching =
    feeAfter(input, input.balanceWon, 0) + input.switchingCostsWon;
  const option = (
    kind: TermOption['kind'],
    ratePercent: number,
    months: number,
    extraWon: number
  ): TermOption => {
    const loan: LoanState = {
      balance: input.balanceWon,
      monthlyRate: toMonthlyRate(ratePercent),
      monthsLeft: months,
    };
    const firstPaymentWon = getPayment(loan, input.method);
    let totalCostWon = extraWon;
    for (let month = 0; month < months; month += 1)
      totalCostWon += payOneMonth(loan, input.method);
    return { kind, months, firstPaymentWon, totalCostWon };
  };

  const options = [
    option('keep', input.ratePercent, remainingMonths, 0),
    option('same-term', input.newRatePercent, remainingMonths, switching),
  ];
  if (termMonths > remainingMonths)
    options.push(
      option('original-term', input.newRatePercent, termMonths, switching)
    );
  return options;
}
