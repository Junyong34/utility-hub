import assert from 'node:assert/strict';
import test from 'node:test';

import { DEFAULT_ASSUMPTIONS } from './assumptions.ts';
import { compareCosts, findBreakEvenRate, planFunding } from './calculation.ts';

// 검산 예시: docs/plans/2026-12-27-jeonse-vs-purchase-calculator-plan.md
const EXAMPLE = {
  priceWon: 700_000_000,
  depositWon: 420_000_000,
  cashWon: 300_000_000,
  area: 'capital',
  isFirstTime: false,
  mortgageRatePercent: 4.98,
  assumptions: DEFAULT_ASSUMPTIONS,
};
const withAssumptions = (changes, input = {}) => ({
  ...EXAMPLE,
  ...input,
  assumptions: { ...DEFAULT_ASSUMPTIONS, ...changes },
});
const manWon = won => Math.round(won / 10_000);
const lastYear = (input, growthPercent, years) =>
  compareCosts(input, growthPercent, years).at(-1);

test('break_even_rates_match_the_reviewed_example_when_default_assumptions_are_used', () => {
  assert.deepEqual(
    [2, 4, 6, 8, 10].map(years =>
      findBreakEvenRate(EXAMPLE, years).ratePercent.toFixed(2)
    ),
    ['3.89', '3.11', '2.82', '2.66', '2.56']
  );
});

test('ten_year_costs_match_the_reviewed_example_when_price_is_flat_or_rises_two_percent', () => {
  assert.deepEqual(
    [0, 2].map(growth => {
      const { purchase, jeonse } = lastYear(EXAMPLE, growth, 10);
      return [manWon(purchase.costWon), manWon(jeonse.costWon)];
    }),
    [
      [23_733, 4_028],
      [8_547, 3_916],
    ]
  );
});

test('cost_equals_money_put_in_minus_money_returned_for_every_year', () => {
  let seed = 7;
  const between = (low, high) => {
    seed = (seed * 16_807) % 2_147_483_647;
    return low + (high - low) * (seed / 2_147_483_647);
  };
  for (let index = 0; index < 150; index += 1) {
    const priceWon = Math.round(between(10, 250)) * 10_000_000;
    const input = withAssumptions(
      {
        jeonseLoanRatePercent: between(0, 9),
        savingsRatePercent: between(0, 6),
        depositGrowthPercent: between(0, 15),
        repairPercent: between(0, 1),
      },
      {
        priceWon,
        depositWon: Math.round((priceWon * between(0.2, 0.95)) / 1e6) * 1e6,
        cashWon: Math.round((priceWon * between(0.5, 1.3)) / 1e6) * 1e6,
        area: ['regulated', 'capital', 'local'][index % 3],
        isFirstTime: index % 2 === 0,
        mortgageRatePercent: between(0, 9),
      }
    );
    for (const row of compareCosts(input, between(-10, 10), 12))
      for (const side of [row.purchase, row.jeonse]) {
        assert.ok(Math.abs(row.paidWon - side.returnedWon - side.costWon) < 1);
        const itemTotal = Object.values(side.items).reduce(
          (total, amount) => total + amount,
          0
        );
        assert.ok(Math.abs(itemTotal - side.costWon) < 1);
      }
  }
});

test('repaid_principal_and_deposit_are_not_costs_when_every_rate_is_zero', () => {
  const input = withAssumptions(
    {
      jeonseLoanRatePercent: 0,
      savingsRatePercent: 0,
      repairPercent: 0,
      depositGrowthPercent: 0,
    },
    { mortgageRatePercent: 0 }
  );
  const { purchase, jeonse } = lastYear(input, 0, 10);
  const { items } = purchase;
  assert.equal(items.interestWon, 0);
  assert.equal(
    Math.round(purchase.costWon),
    Math.round(
      items.acquisitionWon + items.holdingTaxWon + items.saleBrokerageWon
    )
  );
  assert.equal(
    Math.round(jeonse.costWon),
    Math.round(jeonse.items.brokerageWon + jeonse.items.guaranteeWon)
  );
});

test('both_costs_are_equal_when_the_break_even_rate_is_applied', () => {
  for (const years of [2, 5, 10, 20]) {
    const { ratePercent } = findBreakEvenRate(EXAMPLE, years);
    const { purchase, jeonse } = lastYear(EXAMPLE, ratePercent, years);
    assert.ok(Math.abs(purchase.costWon - jeonse.costWon) < 5);
  }
});

test('funding_reports_missing_cash_when_the_loan_limit_is_too_low', () => {
  const plan = planFunding({ ...EXAMPLE, area: 'regulated' });
  assert.equal(plan.kind, 'cash-shortage');
  assert.equal(plan.purchase.loanLimitWon, 280_000_000);
  assert.equal(manWon(plan.purchase.shortageWon), 13_856);
  assert.equal(plan.jeonse.shortageWon, 0);
});

test('loan_total_cap_limits_expensive_homes_in_the_capital_area_but_not_elsewhere', () => {
  const expensive = { ...EXAMPLE, priceWon: 1_600_000_000 };
  assert.equal(planFunding(expensive).purchase.loanLimitWon, 400_000_000);
  assert.equal(
    planFunding({ ...expensive, area: 'local' }).purchase.loanLimitWon,
    1_120_000_000
  );
});

test('no_loan_is_used_when_cash_covers_the_whole_price', () => {
  const plan = planFunding({ ...EXAMPLE, cashWon: 800_000_000 });
  assert.equal(plan.kind, 'ready');
  assert.deepEqual(
    [
      plan.purchase.loanWon,
      plan.purchase.monthlyPaymentWon,
      plan.jeonse.loanWon,
    ],
    [0, 0, 0]
  );
});

test('capital_gains_tax_is_left_out_and_reported_when_sale_price_exceeds_1_2_billion', () => {
  const input = {
    ...EXAMPLE,
    priceWon: 1_150_000_000,
    depositWon: 690_000_000,
    cashWon: 600_000_000,
  };
  const [, second, third] = compareCosts(input, 2, 3);
  assert.equal(second.isGainsTaxExcluded, false);
  assert.equal(third.isGainsTaxExcluded, true);
  assert.equal(third.purchase.items.capitalGainsTaxWon, 0);
  assert.equal(findBreakEvenRate(input, 10).isLowerBound, true);
  assert.equal(findBreakEvenRate(EXAMPLE, 10).isLowerBound, false);
});

test('capital_gains_tax_is_charged_when_a_home_is_sold_at_a_profit_within_two_years', () => {
  const [first, second] = compareCosts(EXAMPLE, 10, 2);
  assert.ok(first.purchase.items.capitalGainsTaxWon > 0);
  assert.equal(second.purchase.items.capitalGainsTaxWon, 0);
});

test('guarantee_fee_is_reported_as_missing_when_deposit_is_over_ninety_percent_of_price', () => {
  const covered = compareCosts(EXAMPLE, 0, 2);
  assert.ok(covered.every(row => !row.isGuaranteeFeeMissing));
  const rows = compareCosts({ ...EXAMPLE, depositWon: 640_000_000 }, 0, 2);
  assert.ok(rows.every(row => row.isGuaranteeFeeMissing));
  assert.equal(rows.at(-1).jeonse.items.guaranteeWon, 0);
});

test('guarantee_fee_uses_the_lower_deposit_cap_outside_the_capital_area', () => {
  const input = { ...EXAMPLE, depositWon: 520_000_000 };
  assert.equal(compareCosts(input, 0, 1)[0].isGuaranteeFeeMissing, false);
  assert.equal(
    compareCosts({ ...input, area: 'local' }, 0, 1)[0].isGuaranteeFeeMissing,
    true
  );
});

test('break_even_is_reported_out_of_range_when_purchase_costs_more_even_at_the_highest_growth', () => {
  assert.deepEqual(
    findBreakEvenRate(withAssumptions({ repairPercent: 100 }), 2),
    { kind: 'above-range' }
  );
});

test('break_even_rises_when_the_mortgage_rate_rises', () => {
  const rates = [3, 4, 5, 6, 7].map(
    mortgageRatePercent =>
      findBreakEvenRate({ ...EXAMPLE, mortgageRatePercent }, 10).ratePercent
  );
  assert.deepEqual(
    rates,
    rates.toSorted((left, right) => left - right)
  );
});
