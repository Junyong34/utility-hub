import assert from 'node:assert/strict';
import test from 'node:test';

import { calculateMortgageLimit } from '../../mortgage-limit-calculator/public.ts';
import { calculateAffordableHomePrice } from './calculation.ts';

const GANGSEO = '11500'; // 규제지역
const DONGDUCHEON = '41250'; // 수도권 비규제지역
const HOUSEHOLD = {
  regionCode: GANGSEO,
  buyerType: 'no-house',
  cashWon: 400_000_000,
  reserveWon: 0,
  annualIncomeWon: 90_000_000,
  monthlyNetIncomeWon: 6_000_000,
  monthlyLivingCostWon: 2_500_000,
  debt: null,
  annualRatePercent: 4.2,
  termYears: 30,
  asOfDate: '2026-12-22',
};
const DEBT = {
  balanceWon: 50_000_000,
  monthlyPaymentWon: 1_000_000,
  overdraftLimitWon: 0,
};

const calculate = (changes = {}) =>
  calculateAffordableHomePrice({ ...HOUSEHOLD, ...changes });
const prices = result => [
  result.safe.priceWon,
  result.tight.priceWon,
  result.max.priceWon,
];

test('safe_price_never_exceeds_tight_and_tight_never_exceeds_max', () => {
  for (const regionCode of [GANGSEO, DONGDUCHEON])
    for (const cashWon of [50_000_000, 200_000_000, 1_500_000_000])
      for (const monthlyLivingCostWon of [1_000_000, 4_000_000, 9_000_000])
        for (const debt of [null, DEBT]) {
          const [safe, tight, max] = prices(
            calculate({ regionCode, cashWon, monthlyLivingCostWon, debt })
          );
          assert.ok(safe <= tight && tight <= max, `${safe}/${tight}/${max}`);
        }
});

test('every_price_is_covered_by_cash_left_after_the_reserve', () => {
  const result = calculate({ reserveWon: 50_000_000 });

  assert.equal(result.usableCashWon, 350_000_000);
  for (const tier of [result.safe, result.tight, result.max]) {
    assert.ok(tier.priceWon > 0);
    assert.ok(tier.requiredCashWon <= 350_000_000);
  }
});

test('max_loan_matches_the_mortgage_limit_calculator', () => {
  for (const regionCode of [GANGSEO, DONGDUCHEON])
    for (const cashWon of [300_000_000, 1_000_000_000, 2_500_000_000])
      for (const buyerType of ['no-house', 'first-time']) {
        const { max } = calculate({ regionCode, cashWon, buyerType });
        const limit = calculateMortgageLimit({
          salePrice: max.priceWon,
          regionCode,
          ownedHouseCount: 0,
          isFirstTime: buyerType === 'first-time',
          annualIncome: HOUSEHOLD.annualIncomeWon,
          existingLoans: [],
          overdraftLimit: 0,
          newLoanRate: HOUSEHOLD.annualRatePercent,
          rateType: 'variable',
          termMonths: 360,
          repaymentMethod: 'equal-payment',
          asOfDate: HOUSEHOLD.asOfDate,
        });
        assert.equal(max.loanWon, limit.commitmentAmount);
        assert.equal(max.loanLimitedBy, limit.blockingReason);
      }
});

test('safe_and_tight_prices_keep_monthly_surplus_at_zero_or_more', () => {
  for (const monthlyLivingCostWon of [2_000_000, 3_000_000, 3_900_000]) {
    const result = calculate({ monthlyLivingCostWon, debt: DEBT });
    assert.ok(result.safe.monthlySurplusWon >= 0);
    assert.ok(result.tight.monthlySurplusWon >= 0);
  }
});

test('safe_price_assumes_higher_rate_lower_income_and_higher_living_cost', () => {
  const { safe } = calculate();

  assert.equal(safe.annualRatePercent, 5.2);
  assert.equal(
    safe.monthlySurplusWon,
    5_400_000 - 2_750_000 - safe.monthlyPaymentWon
  );
});

test('existing_debt_lowers_the_price_and_reports_the_difference', () => {
  const withDebt = calculate({ regionCode: DONGDUCHEON, debt: DEBT });
  const withoutDebt = calculate({ regionCode: DONGDUCHEON });

  assert.ok(withDebt.safe.priceWon < withoutDebt.safe.priceWon);
  assert.equal(
    withDebt.safePriceLostToDebtWon,
    withoutDebt.safe.priceWon - withDebt.safe.priceWon
  );
  assert.equal(withoutDebt.safePriceLostToDebtWon, 0);
});

test('overdraft_limit_lowers_the_max_price_even_when_unused', () => {
  const income = { regionCode: DONGDUCHEON, annualIncomeWon: 50_000_000 };
  assert.ok(
    calculate({
      ...income,
      debt: {
        balanceWon: 0,
        monthlyPaymentWon: 0,
        overdraftLimitWon: 50_000_000,
      },
    }).max.priceWon < calculate(income).max.priceWon
  );
});

test('no_loan_is_used_when_living_costs_leave_nothing_to_repay_with', () => {
  const { safe, tight, max } = calculate({ monthlyLivingCostWon: 7_000_000 });

  assert.equal(safe.loanWon, 0);
  assert.equal(tight.loanWon, 0);
  assert.equal(tight.loanLimitedBy, 'monthly-budget');
  assert.ok(tight.monthlySurplusWon < 0);
  assert.ok(max.loanWon > 0);
});

test('capital_area_owner_is_calculated_without_a_loan', () => {
  const { max, loanHeldForOwner } = calculate({ buyerType: 'owner' });

  assert.equal(loanHeldForOwner, true);
  assert.equal(max.loanWon, 0);
  assert.equal(max.loanLimitedBy, 'owner');
});

test('price_is_zero_when_the_reserve_uses_up_all_cash', () => {
  assert.deepEqual(
    prices(calculate({ cashWon: 30_000_000, reserveWon: 40_000_000 })),
    [0, 0, 0]
  );
});

test('loan_rules_are_marked_outdated_after_the_checked_period', () => {
  assert.equal(calculate().loanRulesCheckedUntil, null);
  assert.equal(
    calculate({ asOfDate: '2027-01-01' }).loanRulesCheckedUntil,
    '2026-12-31'
  );
});

test('unknown_region_has_no_result', () => {
  assert.equal(calculate({ regionCode: '00000' }), null);
});

test('unverified_loan_policy_withholds_home_prices', () => {
  const result = calculate({ asOfDate: '2027-01-01' });
  assert.equal(result.max, null);
  assert.equal(result.safe, null);
});
