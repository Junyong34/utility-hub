import assert from 'node:assert/strict';
import test from 'node:test';

import {
  LOAN_CALCULATOR_MANIFEST,
  calculatePrepaymentFee,
  formatDate,
  parseDate,
} from '../public.ts';

const LOAN_DATE = new Date('2024-01-01T00:00:00.000Z');
const REPAYMENT_DATE = new Date('2024-06-01T00:00:00.000Z');
const MATURITY_DATE = new Date('2034-01-01T00:00:00.000Z');

test('정상 중도상환은 잔존일 비율로 수수료를 반환한다', () => {
  assert.deepEqual(
    calculatePrepaymentFee(
      50_000_000,
      1.5,
      LOAN_DATE,
      REPAYMENT_DATE,
      MATURITY_DATE,
      3
    ),
    {
      prepaymentFee: 645_985,
      remainingDays: 944,
      totalDays: 1_096,
      appliedFeeRate: 1.5,
      isExempted: false,
    }
  );
});

test('30년 대출도 수수료가 붙는 3년만 나누어 1년 뒤에는 처음의 3분의 2를 낸다', () => {
  const { prepaymentFee, remainingDays, totalDays } = calculatePrepaymentFee(
    300_000_000,
    1.2,
    new Date('2025-01-01T00:00:00.000Z'),
    new Date('2026-01-01T00:00:00.000Z'),
    new Date('2055-01-01T00:00:00.000Z')
  );

  assert.deepEqual(
    { prepaymentFee, remainingDays, totalDays },
    { prepaymentFee: 2_400_000, remainingDays: 730, totalDays: 1_095 }
  );
});

test('만기가 면제기간보다 빠르면 만기까지의 일수로 나눈다', () => {
  const { prepaymentFee, totalDays } = calculatePrepaymentFee(
    100_000_000,
    1,
    new Date('2025-01-01T00:00:00.000Z'),
    new Date('2025-07-02T12:00:00.000Z'),
    new Date('2026-01-01T00:00:00.000Z')
  );

  assert.deepEqual(
    { prepaymentFee, totalDays },
    { prepaymentFee: 498_630, totalDays: 365 }
  );
});

test('대출·상환·만기 날짜 순서가 잘못되면 빈 결과를 반환한다', () => {
  const emptyResult = {
    prepaymentFee: 0,
    remainingDays: 0,
    totalDays: 0,
    appliedFeeRate: 0,
    isExempted: false,
  };

  assert.deepEqual(
    {
      loanAfterRepayment: calculatePrepaymentFee(
        50_000_000,
        1.5,
        new Date('2024-07-01T00:00:00.000Z'),
        REPAYMENT_DATE,
        MATURITY_DATE,
        3
      ),
      repaymentAfterMaturity: calculatePrepaymentFee(
        50_000_000,
        1.5,
        LOAN_DATE,
        new Date('2035-01-01T00:00:00.000Z'),
        MATURITY_DATE,
        3
      ),
    },
    {
      loanAfterRepayment: emptyResult,
      repaymentAfterMaturity: emptyResult,
    }
  );
});

test('면제기간 0년은 정상 상환을 즉시 면제로 판정한다', () => {
  assert.deepEqual(
    calculatePrepaymentFee(
      50_000_000,
      1.5,
      LOAN_DATE,
      REPAYMENT_DATE,
      MATURITY_DATE,
      0
    ),
    {
      prepaymentFee: 0,
      remainingDays: 0,
      totalDays: 0,
      appliedFeeRate: 0,
      isExempted: true,
    }
  );
});

test('면제기간 기본값은 3년이며 인자를 생략하면 기간 내 상환에 수수료를 부과한다', () => {
  const result = calculatePrepaymentFee(
    50_000_000,
    1.5,
    LOAN_DATE,
    REPAYMENT_DATE,
    MATURITY_DATE
  );

  assert.equal(result.isExempted, false);
  assert.equal(result.appliedFeeRate, 1.5);
  assert.ok(result.prepaymentFee > 0);
});

test('면제기간은 대출일 기준 달력 날짜(+N년)로 경계를 판정한다', () => {
  const loanDate = new Date('2025-01-01T00:00:00.000Z');
  const maturityDate = new Date('2030-01-01T00:00:00.000Z');

  const beforeBoundary = calculatePrepaymentFee(
    50_000_000,
    1.5,
    loanDate,
    new Date('2027-12-31T00:00:00.000Z'),
    maturityDate,
    3
  );
  const atBoundary = calculatePrepaymentFee(
    50_000_000,
    1.5,
    loanDate,
    new Date('2028-01-01T00:00:00.000Z'),
    maturityDate,
    3
  );

  assert.equal(beforeBoundary.isExempted, false);
  assert.ok(beforeBoundary.prepaymentFee > 0);
  assert.deepEqual(atBoundary, {
    prepaymentFee: 0,
    remainingDays: 0,
    totalDays: 1_095,
    appliedFeeRate: 0,
    isExempted: true,
  });

  // 윤년 포함(2024-01-01 + 3년 = 2027-01-01, 2024-02-29 + 3년 = 2027-02-28)
  const leapYearBefore = calculatePrepaymentFee(
    50_000_000,
    1.5,
    LOAN_DATE,
    new Date('2026-12-31T00:00:00.000Z'),
    maturityDate,
    3
  );
  const leapYearAt = calculatePrepaymentFee(
    50_000_000,
    1.5,
    LOAN_DATE,
    new Date('2027-01-01T00:00:00.000Z'),
    maturityDate,
    3
  );
  const feb29At = calculatePrepaymentFee(
    50_000_000,
    1.5,
    new Date('2024-02-29T00:00:00.000Z'),
    new Date('2027-02-28T00:00:00.000Z'),
    maturityDate,
    3
  );

  assert.equal(leapYearBefore.isExempted, false);
  assert.ok(leapYearBefore.prepaymentFee > 0);
  assert.equal(leapYearAt.isExempted, true);
  assert.equal(leapYearAt.prepaymentFee, 0);
  assert.equal(feb29At.isExempted, true);
  assert.equal(feb29At.prepaymentFee, 0);
});

test('manifest의 면제기간 FAQ 설명은 계산 로직과 동일하게 기간 경과 후 면제를 안내한다', () => {
  const exemptionFaq = LOAN_CALCULATOR_MANIFEST.faq.find(item =>
    item.question.includes('면제기간')
  );
  assert.ok(exemptionFaq);
  assert.equal(exemptionFaq.answer.includes('기간 동안'), false);
  assert.match(exemptionFaq.answer, /지나면|경과 후/);
});

test('공개 날짜 함수는 유효한 날짜를 파싱·포맷하고 잘못된 입력은 거부한다', () => {
  assert.deepEqual(
    {
      parsedDate: parseDate('2024-01-31')?.toISOString(),
      emptyDate: parseDate(''),
      invalidDate: parseDate('not-a-date'),
      formattedDate: formatDate(new Date(2024, 0, 9, 12)),
    },
    {
      parsedDate: '2024-01-31T00:00:00.000Z',
      emptyDate: null,
      invalidDate: null,
      formattedDate: '2024-01-09',
    }
  );
});
