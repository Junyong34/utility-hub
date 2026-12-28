import { parseWonAmount } from '../../../../shared/domain/money-formatting.ts';
import {
  checkLoanTimeline,
  estimateOriginalAmount,
  estimateSwitchingCosts,
  type RefinanceInput,
  type RefinanceMethod,
} from './refinance.ts';

export const DEFAULT_REFINANCE_DRAFT = {
  rate: '',
  'new-rate': '',
  balance: '',
  'loan-date': '',
  term: '30',
  method: 'equal-payment',
  'fee-rate': '',
  'free-share': '0',
  original: '',
  'switching-cost': '',
};
export type RefinanceField = keyof typeof DEFAULT_REFINANCE_DRAFT;
export type RefinanceDraft = Record<RefinanceField, string>;

const REQUIRED_LABELS: Partial<Record<RefinanceField, string>> = {
  rate: '지금 금리',
  'new-rate': '제안받은 금리',
  balance: '남은 대출금',
  'loan-date': '대출받은 날',
  term: '처음 대출 기간',
  'fee-rate': '중도상환수수료율',
};
const RANGES: Partial<Record<RefinanceField, readonly [number, number]>> = {
  rate: [0.1, 20],
  'new-rate': [0.1, 20],
  term: [1, 50],
  'fee-rate': [0, 3],
};
const MIN_BALANCE_WON = 1_000_000;
const MAX_AMOUNT_WON = 100_000_000_000;

type FieldErrors = Partial<Record<RefinanceField, string>>;

export type RefinanceReading =
  | { kind: 'incomplete'; missing: string[]; errors: FieldErrors }
  | {
      kind: 'ready';
      input: RefinanceInput;
      isSwitchingCostEstimated: boolean;
    };

function findErrors(draft: RefinanceDraft, today: string): FieldErrors {
  const errors: FieldErrors = {};
  for (const [name, [min, max]] of Object.entries(RANGES) as [
    RefinanceField,
    readonly [number, number],
  ][]) {
    const value = Number(draft[name]);
    if (draft[name] !== '' && !(value >= min && value <= max))
      errors[name] = `${min}~${max} 사이로 넣어 주세요`;
  }

  const balanceWon = parseWonAmount(draft.balance);
  if (draft.balance !== '') {
    if (balanceWon === null || balanceWon < MIN_BALANCE_WON)
      errors.balance = '100만원 이상 넣어 주세요';
    else if (balanceWon > MAX_AMOUNT_WON)
      errors.balance = '1,000억원까지 넣을 수 있어요';
  }
  const originalWon = parseWonAmount(draft.original);
  if (draft['free-share'] !== '0' && draft.original !== '') {
    if (originalWon === null || originalWon < (balanceWon ?? 0))
      errors.original = '남은 대출금보다 적어요';
  }
  if (
    draft['switching-cost'] !== '' &&
    (parseWonAmount(draft['switching-cost']) ?? Infinity) > MAX_AMOUNT_WON
  )
    errors['switching-cost'] = '금액을 확인해 주세요';

  if (draft['loan-date'] !== '' && draft.term !== '' && !errors.term) {
    const status = checkLoanTimeline({
      loanDate: draft['loan-date'],
      termYears: Number(draft.term),
      asOf: today,
    });
    if (status === 'invalid-date') errors['loan-date'] = '날짜를 확인해 주세요';
    if (status === 'future-loan-date') errors['loan-date'] = '오늘보다 늦어요';
    if (status === 'too-little-left') errors.term = '1년 넘게 남아야 해요';
  }
  return errors;
}

/** 입력란의 문자열을 계산 조건으로 바꾼다. 비워 둔 선택 금액은 추정값으로 채운다. */
export function readRefinanceDraft(
  draft: RefinanceDraft,
  today: string
): RefinanceReading {
  const missing = (
    Object.entries(REQUIRED_LABELS) as [RefinanceField, string][]
  ).flatMap(([name, label]) => (draft[name] === '' ? [label] : []));
  const errors = today === '' ? {} : findErrors(draft, today);
  if (today === '' || missing.length > 0 || Object.keys(errors).length > 0)
    return { kind: 'incomplete', missing, errors };

  const loan = {
    balanceWon: parseWonAmount(draft.balance) ?? 0,
    ratePercent: Number(draft.rate),
    method: draft.method as RefinanceMethod,
    loanDate: draft['loan-date'],
    termYears: Number(draft.term),
    asOf: today,
  };
  const freeRepaymentPercent = Number(draft['free-share']);
  const originalWon =
    freeRepaymentPercent > 0 ? parseWonAmount(draft.original) : null;
  const switchingCostsWon = parseWonAmount(draft['switching-cost']);
  return {
    kind: 'ready',
    isSwitchingCostEstimated: switchingCostsWon === null,
    input: {
      ...loan,
      feeRatePercent: Number(draft['fee-rate']),
      originalAmountWon: originalWon ?? estimateOriginalAmount(loan),
      freeRepaymentPercent,
      newRatePercent: Number(draft['new-rate']),
      switchingCostsWon:
        switchingCostsWon ?? estimateSwitchingCosts(loan.balanceWon).totalWon,
    },
  };
}
