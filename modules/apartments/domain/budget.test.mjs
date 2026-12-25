import assert from 'node:assert/strict';
import test from 'node:test';

import {
  calculateBudgetLoanWon,
  describeCashGap,
  parseApartmentBudget,
  solveApartmentBudget,
} from './budget.ts';
import {
  calculateApartmentFunds,
  DEFAULT_QUICK_CALC_CONDITIONS,
} from './quick-calculation.ts';

const AS_OF_DATE = '2026-12-21';
const GANGSEO = '11500'; // 규제지역
const DONGDUCHEON = '41250'; // 수도권 비규제지역
const NO_HOUSE = {
  heldCashWon: 300_000_000,
  annualIncomeWon: 80_000_000,
  ownedHouseCount: 0,
  reliefType: 'none',
};

function solve(budget, regionCode = GANGSEO) {
  return solveApartmentBudget({ budget, regionCode, asOfDate: AS_OF_DATE });
}

function requiredCashAt(priceWon, budget, regionCode) {
  const conditions = {
    ...DEFAULT_QUICK_CALC_CONDITIONS,
    ownedHouseCount: budget.ownedHouseCount,
    reliefType: budget.reliefType,
  };
  return calculateApartmentFunds({
    regionCode,
    priceWon,
    areaM2: 84,
    loanWon: calculateBudgetLoanWon({
      regionCode,
      priceWon,
      annualIncomeWon: budget.annualIncomeWon,
      conditions,
      asOfDate: AS_OF_DATE,
    }),
    conditions,
    deductDefenseFund: true,
  }).minRequiredCash;
}

test('budget_price_is_the_highest_ten_million_step_the_held_cash_can_cover', () => {
  for (const heldCashWon of [120_000_000, 300_000_000, 900_000_000]) {
    for (const reliefType of ['none', 'first-time']) {
      for (const regionCode of [GANGSEO, DONGDUCHEON]) {
        const budget = { ...NO_HOUSE, heldCashWon, reliefType };
        const { maxPriceWon, requiredCashWon } = solve(budget, regionCode);

        assert.equal(maxPriceWon % 10_000_000, 0);
        assert.equal(
          requiredCashWon,
          requiredCashAt(maxPriceWon, budget, regionCode)
        );
        assert.ok(requiredCashWon <= heldCashWon);
        assert.ok(
          requiredCashAt(maxPriceWon + 10_000_000, budget, regionCode) >
            heldCashWon
        );
      }
    }
  }
});

test('same_budget_buys_a_higher_price_when_the_region_has_looser_loan_rules', () => {
  assert.ok(
    solve(NO_HOUSE, DONGDUCHEON).maxPriceWon >
      solve(NO_HOUSE, GANGSEO).maxPriceWon
  );
});

test('capital_area_home_owner_is_budgeted_without_a_loan', () => {
  const result = solve({ ...NO_HOUSE, ownedHouseCount: 1 });

  assert.equal(result.loanWon, 0);
  assert.equal(result.loanHeldForOwner, true);
  assert.ok(result.maxPriceWon > 0);
  assert.ok(result.maxPriceWon < NO_HOUSE.heldCashWon);
});

test('budget_without_income_uses_cash_only', () => {
  const result = solve({ ...NO_HOUSE, annualIncomeWon: 0 });

  assert.equal(result.loanWon, 0);
  assert.equal(result.loanHeldForOwner, false);
});

test('cash_only_search_restores_the_entered_income_without_borrowing', () => {
  const saved = { ...NO_HOUSE, cashOnly: true };
  const budget = parseApartmentBudget(saved);
  const result = solveApartmentBudget({
    budget,
    regionCode: GANGSEO,
    asOfDate: '2027-01-01',
  });
  assert.deepEqual(budget, saved);
  assert.deepEqual(result, solve({ ...NO_HOUSE, annualIncomeWon: 0 }));
});

test('budget_price_is_zero_when_cash_cannot_cover_any_home', () => {
  assert.equal(
    solve({ ...NO_HOUSE, heldCashWon: 0, annualIncomeWon: 0 }).maxPriceWon,
    0
  );
});

test('budget_marks_loan_rules_as_outdated_after_the_checked_period', () => {
  const at = asOfDate =>
    solveApartmentBudget({ budget: NO_HOUSE, regionCode: GANGSEO, asOfDate })
      .loanRulesCheckedUntil;

  assert.equal(at('2026-12-31'), null);
  assert.equal(at('2027-01-01'), '2026-12-31');
});

test('unknown_region_has_no_budget_result', () => {
  assert.equal(solve(NO_HOUSE, '00000'), null);
});

test('stored_budget_is_restored_only_when_every_field_is_valid', () => {
  assert.deepEqual(parseApartmentBudget({ ...NO_HOUSE, extra: 1 }), NO_HOUSE);
  for (const broken of [
    null,
    [],
    { ...NO_HOUSE, heldCashWon: -1 },
    { ...NO_HOUSE, annualIncomeWon: '80000000' },
    { ...NO_HOUSE, ownedHouseCount: 0.5 },
    { ...NO_HOUSE, reliefType: 'unknown' },
  ]) {
    assert.equal(parseApartmentBudget(broken), null);
  }
});

test('cash_gap_reads_as_left_over_short_or_exact', () => {
  assert.deepEqual([20_000_000, -30_000_000, 0].map(describeCashGap), [
    '사고 2,000만원이 남아요',
    '사려면 3,000만원이 부족해요',
    '딱 맞게 살 수 있어요',
  ]);
});

test('budget_explains_the_binding_limit_at_the_selected_price', () => {
  for (const [region, prices, reason] of [
    [GANGSEO, [390000000, 390000000], 'ltv'],
    [DONGDUCHEON, [460000000, 560000000], 'dsr'],
  ]) {
    const results = [40000000, 60000000].map(annualIncomeWon =>
      solve({ ...NO_HOUSE, annualIncomeWon }, region)
    );
    assert.deepEqual(
      results.map(x => [
        x.maxPriceWon,
        x.mortgage?.salePrice,
        x.mortgage?.bindingReasons,
        x.mortgage?.commitmentAmount === x.loanWon,
      ]),
      prices.map(price => [price, price, [reason], true])
    );
  }
});
test('budget_withholds_unverified_loan_prices_but_keeps_cash_only_search', () => {
  const asOfDate = '2027-01-01';
  const get = annualIncomeWon =>
    solveApartmentBudget({
      regionCode: GANGSEO,
      asOfDate,
      budget: { ...NO_HOUSE, annualIncomeWon },
    });
  assert.equal(get(60000000).maxPriceWon, null);
  assert.ok(get(0).maxPriceWon > 0);
  assert.equal(
    calculateBudgetLoanWon({
      regionCode: GANGSEO,
      asOfDate,
      conditions: DEFAULT_QUICK_CALC_CONDITIONS,
      priceWon: 500000000,
      annualIncomeWon: 60000000,
    }),
    null
  );
});
