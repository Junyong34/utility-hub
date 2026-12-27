import type { EligibilityCheck } from '../../../../shared/contracts/eligibility.ts';
import { isRentTaxCreditYear, RENT_TAX_CREDIT_POLICY } from './policies.ts';

export type RentTaxIncome =
  | { kind: 'wages-only' }
  | { kind: 'combined'; amount: number | null };

export type RentTaxHousehold =
  | { kind: 'standard' }
  | { kind: 'spouse'; headRent: number | null }
  | { kind: 'unmet' };

export interface RentTaxCreditInput {
  year: number;
  grossSalary: number | null;
  income: RentTaxIncome | null;
  monthlyRent: number | null;
  paidMonths: number | null;
  remainingIncomeTax: number | null;
  household: RentTaxHousehold | null;
  area: number | null;
  assessedValue: number | null;
  expandedAreaLimit: boolean | null;
  addressMatches: boolean | null;
  eligibleLeaseName: boolean | null;
}

interface RentTaxCheck extends EligibilityCheck {
  label: string;
}

export type RentTaxCreditResult =
  | { kind: 'unsupported' | 'incomplete'; message: string }
  | { kind: 'unmet' | 'needs-review'; checks: RentTaxCheck[] }
  | {
      kind: 'calculated';
      checks: RentTaxCheck[];
      credit: number;
      /** 청년으로 인정될 때의 공제액. 이미 17%이거나 청년 규정이 없는 해는 null */
      youthCredit: number | null;
      ratePercent: number;
      rentLimit: number;
      eligibleRent: number;
      excludedRent: number;
      taxReduction: number | null;
    };

const policy = RENT_TAX_CREDIT_POLICY;

function check(
  label: string,
  value: boolean | null,
  reasons: { met: string; unmet: string; unknown: string }
): RentTaxCheck {
  if (value === null)
    return { label, status: 'needs-review', reason: reasons.unknown };
  return value
    ? { label, status: 'met', reason: reasons.met }
    : { label, status: 'unmet', reason: reasons.unmet };
}

function isWon(value: number | null): value is number {
  return value !== null && Number.isSafeInteger(value) && value >= 0;
}

function meetsDwellingCriteria(input: RentTaxCreditInput): boolean | null {
  const { area, assessedValue, expandedAreaLimit } = input;
  const priceKnown = isWon(assessedValue) && assessedValue > 0;
  if (priceKnown && assessedValue <= policy.assessedValueLimit) return true;

  if (area === null || !Number.isFinite(area) || area <= 0) return null;
  if (area <= policy.standardAreaLimit) return true;
  if (area <= policy.expandedAreaLimit && expandedAreaLimit !== false) {
    return expandedAreaLimit;
  }

  return priceKnown ? false : null;
}

export function calculateRentTaxCredit(
  input: RentTaxCreditInput
): RentTaxCreditResult {
  if (!isRentTaxCreditYear(input.year)) {
    return {
      kind: 'unsupported',
      message:
        '아직 지원하지 않는 기간이에요. 2026년과 2027년에 낸 월세만 계산할 수 있어요.',
    };
  }

  const yearPolicy = policy.years[input.year];
  const {
    grossSalary,
    monthlyRent,
    paidMonths,
    remainingIncomeTax,
    household,
    income,
  } = input;
  const combinedIncome = income?.kind === 'combined' ? income.amount : null;
  const headRent = household?.kind === 'spouse' ? household.headRent : 0;
  const incomeKnown = income?.kind === 'wages-only' || isWon(combinedIncome);
  const incomeFails =
    (isWon(grossSalary) &&
      (grossSalary === 0 || grossSalary > policy.grossSalaryLimit)) ||
    (isWon(combinedIncome) && combinedIncome > policy.combinedIncomeLimit);
  const checks = [
    check(
      '소득',
      incomeFails ? false : isWon(grossSalary) && incomeKnown ? true : null,
      {
        met: '근로소득과 합산 종합소득금액이 적용 범위에 들어요.',
        unmet:
          '근로소득이 있고 총급여 8,000만 원 이하, 합산 종합소득금액 7,000만 원 이하여야 해요.',
        unknown: '총급여와 합산할 다른 종합소득이 있는지 확인해 주세요.',
      }
    ),
    check(
      '무주택 세대',
      household === null ? null : household.kind !== 'unmet',
      {
        met: '입력한 세대 요건을 충족해요.',
        unmet: '과세기간 말일 기준 무주택 세대의 공제 대상이어야 해요.',
        unknown: '연말 무주택 여부와 공제를 신청할 사람을 확인해 주세요.',
      }
    ),
    check('주택', meetsDwellingCriteria(input), {
      met: '전용면적 또는 기준시가 요건을 충족해요.',
      unmet: '적용 전용면적을 넘고 기준시가도 4억 원을 초과해요.',
      unknown: '전용면적과 적용 면적 기준 또는 기준시가를 확인해 주세요.',
    }),
    check('전입신고', input.addressMatches, {
      met: '주민등록상 주소와 임대차계약서 주소가 일치해요.',
      unmet: '전입신고 후 주민등록상 주소와 임대차계약서 주소가 같아야 해요.',
      unknown: '주민등록상 주소와 임대차계약서 주소가 같은지 확인해 주세요.',
    }),
    check('계약 명의', input.eligibleLeaseName, {
      met: '본인 또는 기본공제 대상자 명의의 계약이에요.',
      unmet: '본인 또는 기본공제 대상자가 맺은 계약이어야 해요.',
      unknown: '임대차계약서의 임차인을 확인해 주세요.',
    }),
  ];
  if (household?.kind === 'spouse') {
    checks.push(
      check('세대주 월세', isWon(headRent) && headRent > 0 ? true : null, {
        met: '세대주가 공제에 적용한 월세액을 연간 한도에서 먼저 빼요.',
        unmet: '세대주 공제액을 확인해 주세요.',
        unknown: '세대주가 공제에 적용한 월세액을 입력해 주세요.',
      })
    );
  }

  if (checks.some(item => item.status === 'unmet'))
    return { kind: 'unmet', checks };
  if (
    !isWon(grossSalary) ||
    !isWon(headRent) ||
    checks.some(item => item.status === 'needs-review')
  ) {
    return { kind: 'needs-review', checks };
  }
  if (
    !isWon(monthlyRent) ||
    monthlyRent === 0 ||
    paidMonths === null ||
    !Number.isInteger(paidMonths) ||
    paidMonths < 1 ||
    paidMonths > 12 ||
    !Number.isSafeInteger(monthlyRent * paidMonths)
  ) {
    return {
      kind: 'incomplete',
      message: '월세와 낸 개월 수(1~12개월)를 확인해 주세요.',
    };
  }
  if (remainingIncomeTax !== null && !isWon(remainingIncomeTax)) {
    return {
      kind: 'incomplete',
      message: '공제 전에 남은 소득세액을 원 단위로 입력해 주세요.',
    };
  }

  const ratePercent =
    grossSalary <= policy.higherRateGrossSalaryLimit &&
    (combinedIncome ?? 0) <= policy.higherRateCombinedIncomeLimit
      ? policy.higherRatePercent
      : policy.ratePercent;
  const paidRent = monthlyRent * paidMonths;
  const rentLimit = Math.max(0, yearPolicy.rentLimit - headRent);
  const eligibleRent = Math.min(paidRent, rentLimit);
  const creditAt = (percent: number) =>
    Math.floor((eligibleRent * percent) / 100);
  const credit = creditAt(ratePercent);

  return {
    kind: 'calculated',
    checks,
    credit,
    youthCredit:
      yearPolicy.youthHigherRate && ratePercent < policy.higherRatePercent
        ? creditAt(policy.higherRatePercent)
        : null,
    ratePercent,
    rentLimit,
    eligibleRent,
    excludedRent: paidRent - eligibleRent,
    taxReduction:
      remainingIncomeTax === null ? null : Math.min(credit, remainingIncomeTax),
  };
}
