import assert from 'node:assert/strict';
import test from 'node:test';

import {
  checkLoanTimeline,
  compareRefinance,
  compareRepaymentTerms,
  estimateOriginalAmount,
  estimateSwitchingCosts,
  findRateCeiling,
  getExitFees,
  rankChoices,
} from './refinance.ts';

// 검산 예시: docs/plans/2026-12-27-mortgage-refinance-calculator-plan.md
const EXAMPLE = {
  balanceWon: 300_000_000,
  ratePercent: 4.98,
  method: 'equal-payment',
  loanDate: '2025-12-27',
  termYears: 30,
  feeRatePercent: 0.75,
  originalAmountWon: 304_500_000,
  freeRepaymentPercent: 0,
  newRatePercent: 4.48,
  switchingCostsWon: 630_000,
  asOf: '2026-12-27',
};
const manWon = won => Math.round(won / 10_000);
const example = changes => ({ ...EXAMPLE, ...changes });
const costsAt = (input, month) => {
  const { keepWon, nowWon, waitWon } = compareRefinance(input).months[month];
  return [keepWon, nowWon, waitWon].map(won =>
    won === null ? null : manWon(won)
  );
};

/** 같은 난수열을 써서 실패를 다시 재현할 수 있다. */
function randomInputs(count) {
  let seed = 20261227;
  const random = () => {
    seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
    return seed / 2_147_483_648;
  };
  return Array.from({ length: count }, () =>
    example({
      balanceWon: Math.round(50_000_000 + random() * 900_000_000),
      ratePercent: 3 + random() * 4,
      newRatePercent: 2 + random() * 4,
      feeRatePercent: random() * 1.4,
      termYears: 15 + Math.floor(random() * 25),
      switchingCostsWon: Math.round(random() * 2_000_000),
      method: random() < 0.5 ? 'equal-payment' : 'equal-principal',
      loanDate: `${2022 + Math.floor(random() * 4)}-0${1 + Math.floor(random() * 9)}-15`,
    })
  );
}

test('costs_match_the_reviewed_example_when_the_loan_is_one_year_old', () => {
  assert.deepEqual(
    [costsAt(EXAMPLE, 60), costsAt(EXAMPLE, 120)],
    [
      [7_162, 6_633, 6_793],
      [13_585, 12_345, 12_522],
    ]
  );
});

test('recovery_month_and_rate_ceiling_match_the_reviewed_example', () => {
  const { recoveryMonth, waitMonths, prepaymentFeeWon, firstMonthSavingWon } =
    compareRefinance(EXAMPLE);

  assert.deepEqual(
    {
      recoveryMonth,
      waitMonths,
      fee: manWon(prepaymentFeeWon),
      saving: firstMonthSavingWon,
      ceiling: findRateCeiling(EXAMPLE, 60),
    },
    {
      recoveryMonth: 18,
      waitMonths: 24,
      fee: 150,
      saving: 125_000,
      ceiling: 4.83,
    }
  );
});

test('recovery_month_moves_as_reviewed_when_one_condition_changes', () => {
  const cases = [
    { newRatePercent: 4.78 },
    { newRatePercent: 3.98 },
    { feeRatePercent: 1.2 },
    { switchingCostsWon: 1_260_000 },
    { loanDate: '2023-12-27' },
  ];

  assert.deepEqual(
    cases.map(changes => compareRefinance(example(changes)).recoveryMonth),
    [43, 9, 25, 23, 6]
  );
});

test('waiting_costs_less_only_when_the_rate_gap_is_smaller_than_a_third_of_the_fee_rate', () => {
  const [, smallGapNow, smallGapWait] = costsAt(
    example({ newRatePercent: 4.78 }),
    60
  );
  const [, bigGapNow, bigGapWait] = costsAt(
    example({ newRatePercent: 4.58 }),
    60
  );

  assert.ok(smallGapWait < smallGapNow);
  assert.ok(bigGapNow < bigGapWait);
});

test('every_choice_costs_the_same_when_nothing_changes_and_switching_is_free', () => {
  const { months, recoveryMonth } = compareRefinance(
    example({ newRatePercent: 4.98, feeRatePercent: 0, switchingCostsWon: 0 })
  );

  assert.equal(recoveryMonth, null);
  for (const { keepWon, nowWon } of months)
    assert.ok(Math.abs(keepWon - nowWon) < 1);
});

test('monthly_costs_equal_the_closed_form_balance_when_loans_are_equal_payment', () => {
  const balanceAfter = (principal, ratePercent, term, paid) => {
    const rate = ratePercent / 1200;
    const growth = (1 + rate) ** term;
    return (principal * (growth - (1 + rate) ** paid)) / (growth - 1);
  };
  const interestPaid = (principal, ratePercent, term, paid) => {
    const rate = ratePercent / 1200;
    const payment = (principal * rate) / (1 - (1 + rate) ** -term);
    return (
      payment * paid -
      (principal - balanceAfter(principal, ratePercent, term, paid))
    );
  };

  for (const input of randomInputs(200)) {
    if (input.method !== 'equal-payment') continue;
    const { months, remainingMonths, prepaymentFeeWon } =
      compareRefinance(input);
    const month = months.length - 1;
    const { balanceWon, ratePercent, newRatePercent, switchingCostsWon } =
      input;
    const keep = interestPaid(balanceWon, ratePercent, remainingMonths, month);
    const now =
      interestPaid(balanceWon, newRatePercent, remainingMonths, month) +
      prepaymentFeeWon +
      switchingCostsWon;
    assert.ok(Math.abs(months[month].keepWon - keep) < 1);
    assert.ok(Math.abs(months[month].nowWon - now) < 1);
  }
});

test('switching_at_the_rate_ceiling_never_costs_more_and_one_step_above_does', () => {
  for (const input of randomInputs(100)) {
    const ceiling = findRateCeiling(input, 60);
    if (ceiling === null) continue;
    const gapAt = newRatePercent => {
      const { keepWon, nowWon } = compareRefinance({ ...input, newRatePercent })
        .months[60];
      return keepWon - nowWon;
    };
    assert.ok(gapAt(ceiling) >= -1);
    assert.ok(gapAt(ceiling + 0.01) < 0);
  }
});

test('no_rate_ceiling_exists_when_costs_exceed_all_interest_in_the_period', () => {
  assert.equal(
    findRateCeiling(example({ switchingCostsWon: 50_000_000 }), 12),
    null
  );
});

test('waiting_is_not_offered_when_the_fee_is_already_gone', () => {
  const inputs = [
    example({ loanDate: '2023-12-27' }),
    example({ feeRatePercent: 0 }),
  ];

  assert.deepEqual(
    inputs.map(input => {
      const { waitMonths, prepaymentFeeWon, months } = compareRefinance(input);
      return [waitMonths, prepaymentFeeWon, months[60].waitWon];
    }),
    [
      [0, 0, null],
      [0, 0, null],
    ]
  );
});

test('fee_remains_until_the_day_before_the_third_anniversary', () => {
  const { waitMonths, prepaymentFeeWon } = compareRefinance(
    example({ loanDate: '2023-12-28' })
  );

  assert.equal(waitMonths, 1);
  assert.ok(prepaymentFeeWon > 0);
});

test('fee_applies_only_above_the_free_share_of_the_original_loan', () => {
  // (3억 − 3억 450만 × 30%) × 0.55% × 731일 ÷ 1,096일
  const input = example({ feeRatePercent: 0.55, freeRepaymentPercent: 30 });
  const { prepaymentFeeWon, monthlyFeeDropWon } = compareRefinance(input);

  assert.deepEqual([prepaymentFeeWon, monthlyFeeDropWon], [765_399, 31_877]);
});

test('no_fee_or_waiting_remains_when_the_free_share_covers_the_balance', () => {
  const { prepaymentFeeWon, waitMonths, monthlyFeeDropWon } = compareRefinance(
    example({
      balanceWon: 80_000_000,
      originalAmountWon: 300_000_000,
      freeRepaymentPercent: 30,
    })
  );

  assert.deepEqual(
    [prepaymentFeeWon, waitMonths, monthlyFeeDropWon],
    [0, 0, 0]
  );
});

test('larger_free_share_never_raises_the_cost_of_switching', () => {
  for (const input of randomInputs(60)) {
    const originalAmountWon = estimateOriginalAmount(input);
    const costs = [0, 10, 30, 50].map(
      freeRepaymentPercent =>
        compareRefinance({ ...input, originalAmountWon, freeRepaymentPercent })
          .months[12].nowWon
    );
    assert.deepEqual(
      costs,
      [...costs].sort((a, b) => b - a)
    );
  }
});

test('original_amount_is_estimated_from_scheduled_repayments', () => {
  assert.deepEqual(
    ['equal-payment', 'equal-principal'].map(method =>
      manWon(estimateOriginalAmount(example({ method })))
    ),
    [30_451, 31_034]
  );
});

test('no_recovery_month_exists_when_the_new_rate_is_higher', () => {
  assert.equal(
    compareRefinance(example({ newRatePercent: 5.2 })).recoveryMonth,
    null
  );
});

test('comparison_stops_at_the_last_full_year_when_little_time_is_left', () => {
  const { months, maxYears } = compareRefinance(
    example({ loanDate: '2020-12-27', termYears: 10 })
  );

  assert.deepEqual([maxYears, months.length], [4, 49]);
});

test('exit_fees_restart_when_the_loan_is_switched', () => {
  const [oneYear, threeYears] = [12, 36].map(month =>
    getExitFees(EXAMPLE, month)
  );

  assert.deepEqual(
    [manWon(oneYear.keepWon), manWon(oneYear.nowWon)],
    [74, 147]
  );
  assert.deepEqual(threeYears, { keepWon: 0, nowWon: 0 });
});

test('choices_are_ranked_by_how_much_less_they_cost_than_keeping', () => {
  const rank = (changes, month) => {
    const { choices, isClose } = rankChoices(
      compareRefinance(example(changes)),
      month
    );
    return [
      choices.map(({ kind, savingWon }) => [kind, manWon(savingWon)]),
      isClose,
    ];
  };

  assert.deepEqual(
    [
      rank({}, 60),
      rank({}, 12),
      rank({ newRatePercent: 4.78 }, 60),
      rank({ loanDate: '2023-12-27' }, 60),
    ],
    [
      [
        [
          ['now', 529],
          ['wait', 369],
          ['keep', 0],
        ],
        false,
      ],
      [
        [
          ['keep', 0],
          ['now', -63],
        ],
        false,
      ],
      [
        [
          ['wait', 110],
          ['now', 84],
          ['keep', 0],
        ],
        true,
      ],
      [
        [
          ['now', 676],
          ['keep', 0],
        ],
        false,
      ],
    ]
  );
});

test('longer_new_term_lowers_the_payment_but_raises_the_total', () => {
  assert.deepEqual(
    compareRepaymentTerms(EXAMPLE).map(
      ({ kind, months, firstPaymentWon, totalCostWon }) => [
        kind,
        months,
        manWon(firstPaymentWon),
        manWon(totalCostWon),
      ]
    ),
    [
      ['keep', 348, 163, 26_757],
      ['same-term', 348, 154, 23_855],
      ['original-term', 360, 152, 24_807],
    ]
  );
});

test('timeline_reports_why_the_comparison_is_not_possible', () => {
  assert.deepEqual(
    [
      EXAMPLE,
      example({ loanDate: '2026-12-28' }),
      example({ loanDate: '2017-06-01', termYears: 10 }),
      example({ loanDate: '' }),
    ].map(checkLoanTimeline),
    ['ok', 'future-loan-date', 'too-little-left', 'invalid-date']
  );
});

test('online_switching_opens_on_the_day_six_months_after_the_loan', () => {
  assert.deepEqual(
    ['2026-06-27', '2026-06-28', '2026-09-27'].map(
      loanDate =>
        compareRefinance(example({ loanDate })).monthsUntilOnlineSwitching
    ),
    [0, 1, 3]
  );
});

test('switching_costs_are_estimated_from_the_balance', () => {
  assert.deepEqual(estimateSwitchingCosts(300_000_000), {
    stampTaxWon: 75_000,
    housingBondWon: 504_000,
    cancellationWon: 50_000,
    totalWon: 629_000,
  });
});
