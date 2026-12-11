import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateAnnualDebtService,
  estimateMaxNewLoanAmount,
  resolveDsrPolicy,
  solveMaxPrincipalByDsr,
} from '../public.ts';

const ANNUAL_INCOME = 60_000_000;
const REGULATORY_LIMIT_RATIO = 0.4;

function createLoan(overrides = {}) {
  return {
    id: 'new-loan',
    name: '신규 대출',
    loanType: 'mortgage',
    balance: 0,
    annualRate: 4.2,
    termMonths: 360,
    repaymentMethod: 'equal-payment',
    rateType: 'variable',
    regionType: 'capital',
    ...overrides,
  };
}

function createInput({ newLoan = createLoan(), existingLoans = [] } = {}) {
  return {
    annualIncome: ANNUAL_INCOME,
    policyContext: {
      policyVersion: '2026-h2',
      lenderGroup: 'bank',
      existingLoans,
      newLoan,
    },
    existingLoans,
    newLoan,
  };
}

function getStressedAnnualDebtService(input, principal) {
  const newLoan = { ...input.newLoan, balance: principal };
  const { appliedStressRate } = resolveDsrPolicy({
    ...input.policyContext,
    newLoan,
  });

  return [
    ...input.existingLoans.map(loan => calculateAnnualDebtService(loan)),
    calculateAnnualDebtService(newLoan, appliedStressRate),
  ].reduce((sum, service) => sum + service.totalAnnualDebtService, 0);
}

const existingLoan = createLoan({
  id: 'existing',
  name: '보유 대출',
  balance: 50_000_000,
});

for (const repaymentMethod of ['equal-payment', 'equal-principal']) {
  test(`${repaymentMethod} 역산 원금은 DSR 한도를 넘지 않고 1원을 더 빌리면 넘는다`, () => {
    for (const regionType of ['capital', 'local']) {
      for (const existingLoans of [[], [existingLoan]]) {
        const input = createInput({
          newLoan: createLoan({ repaymentMethod, regionType }),
          existingLoans,
        });
        const { principal } = solveMaxPrincipalByDsr(input);
        const limit = ANNUAL_INCOME * REGULATORY_LIMIT_RATIO;

        assert.ok(principal > 0);
        assert.ok(getStressedAnnualDebtService(input, principal) <= limit);
        assert.ok(getStressedAnnualDebtService(input, principal + 1) > limit);
      }
    }
  });
}

test('역산 원금은 기존 최대 한도 계산과 같고 적용 금리와 정책 버전을 함께 준다', () => {
  const input = createInput();

  assert.deepEqual(solveMaxPrincipalByDsr(input), {
    principal: estimateMaxNewLoanAmount(input).maxLoanAmount,
    appliedStressRate: 3,
    policyVersion: '2026-h2',
  });
  assert.equal(solveMaxPrincipalByDsr(input).principal, 294_642_787);
});

test('신용대출 적용 금리는 입력 잔액이 아니라 역산한 원금을 기준으로 정한다', () => {
  const input = createInput({
    newLoan: createLoan({
      loanType: 'credit',
      regionType: 'none',
      balance: 10_000_000,
      termMonths: 120,
    }),
  });
  const result = solveMaxPrincipalByDsr(input);

  assert.ok(result.principal > 100_000_000);
  assert.equal(result.appliedStressRate, 1.5);
});

test('기존 부채만으로 한도를 넘으면 역산 원금은 0원이다', () => {
  const input = createInput({
    existingLoans: [{ ...existingLoan, balance: 500_000_000 }],
  });

  assert.deepEqual(solveMaxPrincipalByDsr(input), {
    principal: 0,
    appliedStressRate: 3,
    policyVersion: '2026-h2',
  });
});
