import assert from 'node:assert/strict';
import test from 'node:test';

import {
  SAMPLE_FEASIBILITY_INPUT,
  SCENARIO_PRESETS,
  calculatePurchaseReport,
} from './report.ts';

test('feasibility benchmark matches −5,448,840 cash gap and +290,339 monthly surplus at 4% 400M loan', () => {
  const report = calculatePurchaseReport(SAMPLE_FEASIBILITY_INPUT);
  const base = report.scenarios.base;

  assert.equal(base.funds.cashGap, -5_448_840);
  assert.equal(base.monthlyCashflow.surplusWon, 290_339);
  assert.equal(base.monthlyCashflow.goalGapWon, -9_661);
  assert.equal(base.loanSchedule.firstMonthPaymentWon, 1_909_661);
  assert.ok(base.mortgageLimit !== null);
  assert.equal(base.mortgageLimit.commitmentAmount, 420_000_000);
  assert.ok(
    report.statusBadges.some(badge => badge.code === 'cash-shortage'),
    '현금 부족 배지가 포함되어야 합니다.'
  );
  assert.ok(
    report.statusBadges.some(badge => badge.code === 'monthly-goal-shortfall'),
    '월 목표 미달 배지가 포함되어야 합니다.'
  );
});

test('scenario presets apply non-cumulatively to original input and decompose monthly delta vs contingency delta', () => {
  assert.deepEqual(
    SCENARIO_PRESETS.map(preset => ({
      id: preset.id,
      rateDeltaPct: preset.rateDeltaPct,
      netIncomeDeltaRatio: preset.netIncomeDeltaRatio,
      livingCostDeltaRatio: preset.livingCostDeltaRatio,
      contingencyRatio: preset.contingencyRatio,
    })),
    [
      {
        id: 'base',
        rateDeltaPct: 0,
        netIncomeDeltaRatio: 0,
        livingCostDeltaRatio: 0,
        contingencyRatio: 5,
      },
      {
        id: 'conservative',
        rateDeltaPct: 1,
        netIncomeDeltaRatio: -0.1,
        livingCostDeltaRatio: 0.1,
        contingencyRatio: 10,
      },
      {
        id: 'crisis',
        rateDeltaPct: 2,
        netIncomeDeltaRatio: -0.2,
        livingCostDeltaRatio: 0.2,
        contingencyRatio: 15,
      },
    ]
  );

  const first = calculatePurchaseReport(SAMPLE_FEASIBILITY_INPUT);
  const second = calculatePurchaseReport(SAMPLE_FEASIBILITY_INPUT);

  assert.deepEqual(first.scenarios.conservative, second.scenarios.conservative);
  assert.equal(
    first.scenarios.conservative.monthlyCashflow.rateDeltaFromBaseWon < 0,
    true
  );
  assert.equal(
    first.scenarios.conservative.monthlyCashflow.incomeDeltaFromBaseWon,
    -550_000
  );
  assert.equal(
    first.scenarios.conservative.monthlyCashflow.livingCostDeltaFromBaseWon < 0,
    true
  );
  assert.equal(
    first.scenarios.conservative.funds.contingencyDeltaFromBaseWon > 0,
    true
  );
});

test('withholds mortgage limit judgment and eligibility verdict on 2027-01-01 while allowing 2026-12-31 boundary and preserving manual loan repayment', () => {
  const onBoundary = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    applicationDate: '2026-12-31',
  });
  assert.equal(onBoundary.policyScope.dsrStatus, 'verified');
  assert.equal(onBoundary.policyScope.canJudgeMortgageLimit, true);
  assert.ok(onBoundary.scenarios.base.mortgageLimit !== null);

  const afterBoundary = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    heldCashWon: 500_000_000,
    applicationDate: '2027-01-01',
  });

  assert.equal(afterBoundary.policyScope.dsrStatus, 'needs-verification');
  assert.equal(afterBoundary.policyScope.canJudgeMortgageLimit, false);
  assert.equal(afterBoundary.scenarios.base.mortgageLimit, null);
  assert.equal(
    afterBoundary.scenarios.base.loanSchedule.firstMonthPaymentWon,
    1_909_661
  );
  assert.ok(
    afterBoundary.statusBadges.some(badge => badge.code === 'policy-unverified')
  );
  assert.ok(
    !afterBoundary.statusBadges.some(badge => badge.code === 'sufficient')
  );
});

test('does not double-subtract defense fund across Seoul and Incheon and exposes commitment vs net disbursement', () => {
  const incheonInsured = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    regionCode: '28185',
    hasDefenseFundInsurance: true,
  });
  const incheonUninsured = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    regionCode: '28185',
    hasDefenseFundInsurance: false,
  });

  assert.equal(incheonInsured.regionalDefenseFundWon, 48_000_000);
  assert.ok(incheonUninsured.scenarios.base.mortgageLimit !== null);
  assert.equal(
    incheonUninsured.scenarios.base.mortgageLimit.defenseFundAmount,
    48_000_000
  );
  assert.equal(
    incheonUninsured.scenarios.base.mortgageLimit.commitmentAmount -
      incheonUninsured.scenarios.base.mortgageLimit.netDisbursementAmount,
    48_000_000
  );
  assert.equal(
    incheonUninsured.scenarios.base.funds.minRequiredCash -
      incheonInsured.scenarios.base.funds.minRequiredCash,
    48_000_000
  );
  assert.equal(
    incheonUninsured.scenarios.base.funds.cashGap,
    -5_448_840 - 48_000_000
  );

  const seoulInsured = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    regionCode: '11500',
    hasDefenseFundInsurance: true,
  });
  const seoulUninsured = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    regionCode: '11500',
    hasDefenseFundInsurance: false,
  });

  assert.equal(seoulInsured.regionalDefenseFundWon, 55_000_000);
  assert.ok(seoulUninsured.scenarios.base.mortgageLimit !== null);
  assert.equal(
    seoulUninsured.scenarios.base.mortgageLimit.defenseFundAmount,
    55_000_000
  );
  assert.equal(
    seoulUninsured.scenarios.base.mortgageLimit.commitmentAmount -
      seoulUninsured.scenarios.base.mortgageLimit.netDisbursementAmount,
    55_000_000
  );
  assert.equal(
    seoulUninsured.scenarios.base.funds.minRequiredCash -
      seoulInsured.scenarios.base.funds.minRequiredCash,
    55_000_000
  );
});

test('passes direct exclusive area, tax relief/first-time, senior debt, and capital-area disposal plan to calculators', () => {
  const under85 = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    exclusiveAreaM2: 84,
  });
  const over85 = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    exclusiveAreaM2: 102,
  });
  assert.ok(
    over85.scenarios.base.funds.acquisitionAndPracticalCostWon >
      under85.scenarios.base.funds.acquisitionAndPracticalCostWon
  );

  const firstTimeSeoul = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    regionCode: '11500',
    ownedHouseCount: 0,
    isFirstTime: true,
    acquisitionTaxReliefType: 'first-time',
    annualIncomeWon: 300_000_000,
    purchasePriceWon: 800_000_000,
    collateralValueWon: 800_000_000,
  });
  const regularSeoul = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    regionCode: '11500',
    ownedHouseCount: 0,
    isFirstTime: false,
    acquisitionTaxReliefType: 'none',
    annualIncomeWon: 300_000_000,
    purchasePriceWon: 800_000_000,
    collateralValueWon: 800_000_000,
  });
  assert.ok(firstTimeSeoul.scenarios.base.mortgageLimit !== null);
  assert.ok(regularSeoul.scenarios.base.mortgageLimit !== null);
  assert.ok(
    firstTimeSeoul.scenarios.base.mortgageLimit.ltvLimit >
      regularSeoul.scenarios.base.mortgageLimit.ltvLimit
  );
  assert.ok(
    firstTimeSeoul.scenarios.base.funds.acquisitionAndPracticalCostWon <
      regularSeoul.scenarios.base.funds.acquisitionAndPracticalCostWon
  );

  const withSeniorDebt = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    seniorDebtWon: 50_000_000,
  });
  assert.ok(withSeniorDebt.scenarios.base.mortgageLimit !== null);
  assert.equal(
    withSeniorDebt.scenarios.base.mortgageLimit.ltvLimit,
    370_000_000
  );

  const seoulTempTwoHouse = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    regionCode: '11500',
    ownedHouseCount: 1,
    disposalPlan: 'dispose-within-deadline',
  });
  const seoulKeepTwoHouse = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    regionCode: '11500',
    ownedHouseCount: 1,
    disposalPlan: 'keep',
  });
  assert.equal(seoulTempTwoHouse.scenarios.base.mortgageLimit, null);
  assert.equal(seoulKeepTwoHouse.scenarios.base.mortgageLimit, null);
  assert.equal(
    seoulTempTwoHouse.scenarios.base.loanSchedule.firstMonthPaymentWon,
    1_909_661
  );
  assert.ok(
    seoulTempTwoHouse.scenarios.base.funds.acquisitionAndPracticalCostWon <
      seoulKeepTwoHouse.scenarios.base.funds.acquisitionAndPracticalCostWon
  );

  const busanOneHouse = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    regionCode: '26350',
    ownedHouseCount: 1,
    disposalPlan: 'keep',
    annualIncomeWon: 200_000_000,
  });
  assert.ok(busanOneHouse.scenarios.base.mortgageLimit !== null);
  assert.equal(
    busanOneHouse.scenarios.base.mortgageLimit.ltvLimit,
    360_000_000
  );
});

test('does not count expected inflow toward available cash before balance when timing is same-day-unknown or after-balance', () => {
  const beforeBalance = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    heldCashWon: 180_000_000,
    emergencyFundWon: 0,
    expectedInflowWon: 50_000_000,
    inflowTiming: 'before-balance',
  });
  const sameDayUnknown = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    heldCashWon: 180_000_000,
    emergencyFundWon: 0,
    expectedInflowWon: 50_000_000,
    inflowTiming: 'same-day-unknown',
  });

  assert.equal(
    beforeBalance.scenarios.base.availableCashBeforeBalanceWon,
    230_000_000
  );
  assert.equal(
    sameDayUnknown.scenarios.base.availableCashBeforeBalanceWon,
    180_000_000
  );
  assert.equal(
    sameDayUnknown.scenarios.base.funds.cashGap,
    beforeBalance.scenarios.base.funds.cashGap - 50_000_000
  );
  assert.ok(
    sameDayUnknown.statusBadges.some(
      badge => badge.code === 'inflow-order-unconfirmed'
    )
  );
});

test('blocks sufficient verdict when required fields are missing or debt status is unanswered', () => {
  const report = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    heldCashWon: 500_000_000,
    debtStatus: 'unanswered',
  });

  assert.ok(!report.statusBadges.some(badge => badge.code === 'sufficient'));
  assert.ok(report.statusBadges.some(badge => badge.code === 'missing-inputs'));
});

test('does not double-subtract defense fund between mortgage limit and home buying funds', () => {
  const report = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    hasDefenseFundInsurance: false,
  });

  assert.ok(report.scenarios.base.mortgageLimit !== null);
  const defenseFund = report.scenarios.base.mortgageLimit.defenseFundAmount;
  assert.ok(defenseFund > 0);
  assert.equal(report.scenarios.base.funds.cashGap, -5_448_840 - defenseFund);
});

test('compares desired loan vs valid limit while preserving over-limit input and withholds comparison when policy is unverified', () => {
  const validReport = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    applicationDate: '2026-12-31',
    desiredLoanWon: 500_000_000,
  });

  const validBase = validReport.scenarios.base;
  assert.equal(validBase.loanSchedule.principalWon, 500_000_000);
  assert.ok(validBase.maxLimitComparison !== null);
  assert.equal(validBase.maxLimitComparison.commitmentAmountWon, 420_000_000);
  assert.equal(
    validBase.maxLimitComparison.desiredLoanExceedsLimitByWon,
    80_000_000
  );
  assert.equal(
    validBase.maxLimitComparison.cashGapDeltaFromDesiredWon,
    -80_000_000
  );
  assert.ok(validBase.maxLimitComparison.firstMonthPaymentWon > 0);

  const heldReport = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    applicationDate: '2027-01-01',
    desiredLoanWon: 500_000_000,
  });

  assert.equal(heldReport.scenarios.base.mortgageLimit, null);
  assert.equal(heldReport.scenarios.base.maxLimitComparison, null);
  assert.equal(
    heldReport.scenarios.base.loanSchedule.principalWon,
    500_000_000
  );
  assert.ok(heldReport.scenarios.base.loanSchedule.scheduleRows.length > 0);
});

test('computes maxMonthlyPaymentMonth and milestone scheduleRows across repayment methods', () => {
  const equalPrincipal = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    repaymentMethod: 'equal-principal',
    termMonths: 240,
  });
  const epSchedule = equalPrincipal.scenarios.base.loanSchedule;
  assert.equal(epSchedule.maxMonthlyPaymentMonth, 1);
  assert.equal(epSchedule.scheduleRows[0].month, 1);
  assert.equal(
    epSchedule.scheduleRows[epSchedule.scheduleRows.length - 1].month,
    240
  );
  assert.equal(
    epSchedule.scheduleRows[epSchedule.scheduleRows.length - 1]
      .remainingBalanceWon,
    0
  );

  const lumpSum = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    repaymentMethod: 'lump-sum',
    termMonths: 240,
  });
  const lsSchedule = lumpSum.scenarios.base.loanSchedule;
  assert.equal(lsSchedule.maxMonthlyPaymentMonth, 240);
  assert.equal(
    lsSchedule.scheduleRows[lsSchedule.scheduleRows.length - 1]
      .remainingBalanceWon,
    0
  );
});

test('withholds cash verdict until held cash is answered and treats an explicit 0 won as an answer', () => {
  const unanswered = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    heldCashWon: null,
  });

  assert.ok(unanswered.missingRequiredFields.includes('보유 현금'));
  assert.equal(unanswered.scenarios.base.funds.cashGap, null);
  assert.equal(unanswered.scenarios.conservative.funds.cashGap, null);
  assert.deepEqual(
    unanswered.statusBadges
      .map(badge => badge.code)
      .filter(code => code === 'cash-shortage' || code === 'sufficient'),
    []
  );

  const answeredZero = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    heldCashWon: 0,
  });

  assert.ok(!answeredZero.missingRequiredFields.includes('보유 현금'));
  assert.equal(
    answeredZero.scenarios.base.funds.cashGap,
    -5_448_840 - 230_000_000
  );
  assert.ok(
    answeredZero.statusBadges.some(badge => badge.code === 'cash-shortage')
  );
});

test('withholds monthly surplus until net income, debt status, and living cost are all answered', () => {
  const cases = [
    [{ monthlyNetIncomeWon: null }, ['가구 월 실수령액']],
    [{ debtStatus: 'unanswered' }, ['기존 대출 보유 여부']],
    [{ monthlyLivingCostWon: null }, ['월 생활비']],
  ];

  for (const [override, missingMonthlyFields] of cases) {
    const report = calculatePurchaseReport({
      ...SAMPLE_FEASIBILITY_INPUT,
      ...override,
    });

    assert.deepEqual(report.missingMonthlyFields, missingMonthlyFields);
    assert.equal(report.scenarios.base.monthlyCashflow.surplusWon, null);
    assert.equal(report.scenarios.base.monthlyCashflow.goalGapWon, null);
    assert.ok(
      !report.statusBadges.some(
        badge => badge.code === 'monthly-goal-shortfall'
      )
    );
    assert.equal(
      report.scenarios.base.loanSchedule.firstMonthPaymentWon,
      1_909_661
    );
  }
});

test('excludes before-balance expected inflow when expectedInflowDate is on or after balanceDate and withholds sufficient verdict', () => {
  const validBefore = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    monthlySavingsGoalWon: 0,
    expectedInflowWon: 50_000_000,
    inflowTiming: 'before-balance',
    balanceDate: '2027-02-20',
    expectedInflowDate: '2027-02-19',
  });

  assert.equal(
    validBefore.scenarios.base.availableCashBeforeBalanceWon,
    280_000_000
  );
  assert.equal(validBefore.scenarios.base.funds.cashGap, 44_551_160);
  assert.equal(
    validBefore.scenarios.base.cashflowTimeline.status,
    'calculated'
  );
  assert.ok(
    validBefore.statusBadges.some(badge => badge.code === 'sufficient')
  );

  const lateDateConflict = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    monthlySavingsGoalWon: 0,
    expectedInflowWon: 50_000_000,
    inflowTiming: 'before-balance',
    balanceDate: '2027-02-20',
    expectedInflowDate: '2027-02-21',
  });

  assert.equal(
    lateDateConflict.scenarios.base.availableCashBeforeBalanceWon,
    230_000_000
  );
  assert.equal(
    lateDateConflict.scenarios.conservative.availableCashBeforeBalanceWon,
    230_000_000
  );
  assert.equal(
    lateDateConflict.scenarios.crisis.availableCashBeforeBalanceWon,
    230_000_000
  );
  assert.equal(lateDateConflict.scenarios.base.funds.cashGap, -5_448_840);
  assert.equal(
    lateDateConflict.scenarios.base.cashflowTimeline.status,
    'unconfirmed-order'
  );
  assert.equal(
    lateDateConflict.scenarios.base.cashflowTimeline.endingBalanceWon,
    -5_448_840
  );
  assert.ok(
    lateDateConflict.preCalcNotices.some(
      notice => notice.id === 'inflow-timing'
    )
  );
  assert.ok(
    lateDateConflict.statusBadges.some(
      badge => badge.code === 'inflow-order-unconfirmed'
    )
  );
  assert.ok(
    lateDateConflict.statusBadges.some(badge => badge.code === 'cash-shortage')
  );
  assert.ok(
    !lateDateConflict.statusBadges.some(badge => badge.code === 'sufficient')
  );

  const sameDayConflict = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    heldCashWon: 230_000_000,
    monthlySavingsGoalWon: 0,
    expectedInflowWon: 50_000_000,
    inflowTiming: 'before-balance',
    balanceDate: '2027-02-20',
    expectedInflowDate: '2027-02-20',
  });

  assert.equal(
    sameDayConflict.scenarios.base.availableCashBeforeBalanceWon,
    230_000_000
  );
  assert.equal(
    sameDayConflict.scenarios.base.cashflowTimeline.status,
    'unconfirmed-order'
  );
  assert.equal(
    sameDayConflict.scenarios.base.cashflowTimeline.lowestBalanceWon,
    null
  );
  assert.equal(
    sameDayConflict.scenarios.base.cashflowTimeline.firstShortageDate,
    null
  );
  assert.ok(
    !sameDayConflict.statusBadges.some(badge => badge.code === 'sufficient')
  );
});

test('keeps after-balance inflow out of before-balance cash while recording it once on the timeline date', () => {
  const afterBalance = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    monthlySavingsGoalWon: 0,
    expectedInflowWon: 50_000_000,
    inflowTiming: 'after-balance',
    balanceDate: '2027-02-20',
    expectedInflowDate: '2027-02-26',
  });

  assert.equal(
    afterBalance.scenarios.base.availableCashBeforeBalanceWon,
    230_000_000
  );
  assert.equal(afterBalance.scenarios.base.funds.cashGap, -5_448_840);
  assert.equal(
    afterBalance.scenarios.base.cashflowTimeline.status,
    'calculated'
  );
  assert.equal(
    afterBalance.scenarios.base.cashflowTimeline.endingBalanceWon,
    44_551_160
  );
  const inflowEvents =
    afterBalance.scenarios.base.cashflowTimeline.events.filter(
      event => event.id === 'inflow-expected'
    );
  assert.equal(inflowEvents.length, 1);
  assert.equal(inflowEvents[0].date, '2027-02-26');
  assert.equal(inflowEvents[0].amountWon, 50_000_000);
});

test('preserves total cash estimate when before-balance inflow has no date while holding timeline shortage judgment', () => {
  const noDateBefore = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    monthlySavingsGoalWon: 0,
    expectedInflowWon: 50_000_000,
    inflowTiming: 'before-balance',
    expectedInflowDate: '',
  });

  assert.equal(
    noDateBefore.scenarios.base.availableCashBeforeBalanceWon,
    280_000_000
  );
  assert.equal(noDateBefore.scenarios.base.funds.cashGap, 44_551_160);
  assert.equal(
    noDateBefore.scenarios.base.cashflowTimeline.status,
    'missing-dates'
  );
  assert.equal(
    noDateBefore.scenarios.base.cashflowTimeline.lowestBalanceWon,
    null
  );
  assert.equal(
    noDateBefore.scenarios.base.cashflowTimeline.firstShortageDate,
    null
  );
  assert.ok(
    noDateBefore.scenarios.base.cashflowTimeline.unconfirmedChecks.some(text =>
      text.includes('수령일')
    )
  );
  assert.ok(
    !noDateBefore.statusBadges.some(
      badge => badge.code === 'inflow-order-unconfirmed'
    )
  );
});

test('surfaces interim timeline cash shortage without sufficient badge or double-counting ending shortage', () => {
  const interimShortage = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    monthlySavingsGoalWon: 0,
    heldCashWon: 200_000_000,
    interimPaymentWon: 200_000_000,
    interimDate: '2027-01-01',
    expectedInflowWon: 50_000_000,
    inflowTiming: 'before-balance',
    expectedInflowDate: '2027-02-19',
  });

  assert.equal(interimShortage.scenarios.base.funds.cashGap, 14_551_160);
  assert.equal(
    interimShortage.scenarios.base.cashflowTimeline.status,
    'calculated'
  );
  assert.equal(
    interimShortage.scenarios.base.cashflowTimeline.firstShortageDate,
    '2027-01-01'
  );
  assert.equal(
    interimShortage.scenarios.base.cashflowTimeline.lowestBalanceWon,
    -61_838_040
  );
  assert.equal(
    interimShortage.scenarios.base.cashflowTimeline.endingBalanceWon,
    14_551_160
  );
  const timelineBadge = interimShortage.statusBadges.find(
    badge => badge.code === 'timeline-cash-shortage'
  );
  assert.ok(timelineBadge);
  assert.match(timelineBadge.label, /2027-01-01/);
  assert.match(timelineBadge.label, /61,838,040원/);
  assert.ok(
    !interimShortage.statusBadges.some(badge => badge.code === 'sufficient')
  );
  assert.ok(
    !interimShortage.statusBadges.some(badge => badge.code === 'cash-shortage')
  );
});

test('clears inflow warnings when expectedInflowWon is cleared even if conflicting date remains', () => {
  const clearedAmount = calculatePurchaseReport({
    ...SAMPLE_FEASIBILITY_INPUT,
    expectedInflowWon: 0,
    inflowTiming: 'before-balance',
    balanceDate: '2027-02-20',
    expectedInflowDate: '2027-02-21',
  });

  assert.ok(
    !clearedAmount.preCalcNotices.some(notice => notice.id === 'inflow-timing')
  );
  assert.ok(
    !clearedAmount.statusBadges.some(
      badge => badge.code === 'inflow-order-unconfirmed'
    )
  );
  assert.equal(
    clearedAmount.scenarios.base.cashflowTimeline.unconfirmedChecks.length,
    0
  );
});
