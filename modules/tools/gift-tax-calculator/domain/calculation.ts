import { formatISO, isValid, parseISO, subYears } from 'date-fns';
import { calculateProgressiveTax } from '../../../../shared/domain/progressive-tax.ts';
import { getTaxFilingDeadline } from '../../../../shared/domain/tax-filing.ts';
import { GIFT_TAX_BRACKETS, GIFT_TAX_POLICY as policy } from './policies.ts';

export type GiftRelationship = keyof typeof policy.basic;
export interface PriorGift {
  date: string;
  source: 'same' | 'spouse' | 'other';
  amount: number;
  basic: number;
  special: number;
}
export interface GiftTaxInput {
  date: string;
  relationship: GiftRelationship;
  minor: boolean;
  amount: number;
  debt: number;
  special: boolean;
  history: PriorGift[];
  previousTax: number;
}
export function isAncestor(relationship: GiftRelationship) {
  return (
    relationship === 'parent' ||
    relationship === 'grandparent' ||
    relationship === 'exemptGrandparent'
  );
}

function unsupported(message: string) {
  return { kind: 'unsupported', message } as const;
}
function isWon(amount: number) {
  return Number.isSafeInteger(amount) && amount >= 0;
}

export function calculateGiftTax(input: GiftTaxInput) {
  const { date, relationship, minor, amount, debt, previousTax, history } =
    input;
  const deadline = getTaxFilingDeadline(date, policy.filingMonths);
  if (!deadline || date < policy.from || date > policy.through)
    return unsupported(
      '아직 지원하지 않는 기간입니다. 2026~2027년의 유효한 증여일을 입력하세요.'
    );
  const ancestor = isAncestor(relationship);
  if (
    !Object.hasOwn(policy.basic, relationship) ||
    typeof minor !== 'boolean' ||
    typeof input.special !== 'boolean'
  )
    return unsupported('관계와 연령, 공제 적용 여부를 확인하세요.');
  if (![amount, debt, previousTax].every(isWon) || amount <= debt)
    return unsupported(
      '금액은 원 단위로 입력하고 인수한 채무가 증여액보다 작은지 확인하세요.'
    );
  if (!ancestor && input.special)
    return unsupported(
      '혼인·출산 공제는 직계존속에게 받은 경우에만 적용합니다.'
    );
  const limit =
    ancestor && minor ? policy.minorLimit : policy.basic[relationship];
  const start = formatISO(subYears(parseISO(date), policy.years), {
    representation: 'date',
  });
  let sameAmount = 0,
    sameBasic = 0,
    sameSpecial = 0,
    usedBasic = 0,
    usedSpecial = 0;
  for (const gift of history) {
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(gift.date) ||
      !isValid(parseISO(gift.date)) ||
      gift.date >= date
    )
      return unsupported(
        '이전 증여일은 이번 증여일보다 앞선 날짜여야 합니다. 같은 날 여러 건은 지원하지 않아요.'
      );
    if (gift.date < start) continue;
    if (
      ![gift.amount, gift.basic, gift.special].every(isWon) ||
      !gift.amount ||
      gift.basic + gift.special > gift.amount
    )
      return unsupported(
        '이전 증여액과 해당 건에서 사용한 공제액을 확인하세요.'
      );
    if (gift.special && (!ancestor || gift.date < policy.specialFrom))
      return unsupported(
        '혼인·출산 공제는 2024년부터 직계존속에게 받은 경우에만 적용합니다.'
      );
    usedBasic += gift.basic;
    usedSpecial += gift.special;
    if (gift.source === 'other') continue;
    if (gift.source !== 'same' && !(ancestor && gift.source === 'spouse'))
      return unsupported(
        '증여자가 직계존속일 때만 그 배우자의 증여를 합산합니다.'
      );
    sameAmount += gift.amount;
    sameBasic += gift.basic;
    sameSpecial += gift.special;
  }
  if (usedBasic > limit || usedSpecial > policy.specialLimit)
    return unsupported(
      '이전 공제액이 한도를 넘었어요. 각 증여에서 새로 공제한 금액만 입력하세요.'
    );
  const added = sameAmount >= policy.aggregationMinimum ? sameAmount : 0;
  const current = amount - debt;
  if (!isWon(current + added))
    return unsupported('합산 금액이 계산 가능한 범위를 넘었어요.');
  if (
    added &&
    (relationship === 'grandparent' || relationship === 'exemptGrandparent')
  )
    return unsupported(
      '조부모의 이전 증여액을 합산할 때는 과거 할증과 사망 예외를 개별 확인해야 해요. 이 경우는 지원하지 않아요.'
    );
  // 합산한 건의 과거 공제는 합산 과세표준에도 포함한다. 다른 증여자의 공제는 잔여 한도에만 반영한다.
  const currentBasic = Math.min(current, limit - usedBasic);
  const currentSpecial = input.special
    ? Math.min(current - currentBasic, policy.specialLimit - usedSpecial)
    : 0;
  const basic = currentBasic + (added ? sameBasic : 0);
  const special = currentSpecial + (added ? sameSpecial : 0);
  const taxable = current + added - basic - special;
  const tax =
    taxable < policy.taxMinimum
      ? 0
      : Math.floor(calculateProgressiveTax(taxable, GIFT_TAX_BRACKETS));
  const surchargePercent =
    minor && amount > policy.minorThreshold
      ? policy.minorSurchargePercent
      : policy.surchargePercent;
  const surcharge =
    relationship === 'grandparent'
      ? Math.floor((tax * surchargePercent) / 100)
      : 0;
  const priorBase = added ? added - sameBasic - sameSpecial : 0;
  if (priorBase >= policy.taxMinimum && !previousTax)
    return unsupported(
      '합산 대상의 과거 산출세액을 확인하세요. 과거 감면이나 특례는 지원하지 않아요.'
    );
  if (previousTax && priorBase < policy.taxMinimum)
    return unsupported(
      '합산할 과거 과세표준과 이전 산출세액이 맞지 않아요. 합산 대상만 입력하세요.'
    );
  // 제58조 한도 계산 중 원 단위가 유실되지 않도록 정수로 곱한 뒤 나눈다.
  const cap = taxable
    ? Number((BigInt(tax) * BigInt(priorBase)) / BigInt(taxable))
    : 0;
  const priorCredit = Math.min(tax, previousTax, cap);
  const beforeFiling = tax + surcharge - priorCredit;
  const filingCredit = Math.floor((beforeFiling * policy.filingPercent) / 100);
  const due = Math.floor((beforeFiling - filingCredit) / 10) * 10;
  return {
    kind: 'calculated',
    added,
    basic,
    special,
    taxable,
    tax,
    surcharge,
    priorCredit,
    filingCredit,
    due,
    net: current - due,
    deadline,
    debt,
  } as const;
}
export type GiftTaxResult = ReturnType<typeof calculateGiftTax>;
