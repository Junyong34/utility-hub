import assert from 'node:assert/strict';
import test from 'node:test';

import { DEFAULT_REFINANCE_DRAFT, readRefinanceDraft } from './draft.ts';

const TODAY = '2026-12-27';
const FILLED = {
  ...DEFAULT_REFINANCE_DRAFT,
  balance: '300,000,000',
  rate: '4.98',
  'new-rate': '4.48',
  'loan-date': '2025-12-27',
  'fee-rate': '0.55',
};
const read = changes => readRefinanceDraft({ ...FILLED, ...changes }, TODAY);

test('empty_fields_are_listed_before_anything_is_calculated', () => {
  assert.deepEqual(readRefinanceDraft(DEFAULT_REFINANCE_DRAFT, TODAY), {
    kind: 'incomplete',
    missing: [
      '지금 금리',
      '제안받은 금리',
      '남은 대출금',
      '대출받은 날',
      '중도상환수수료율',
    ],
    errors: {},
  });
});

test('blank_optional_amounts_are_filled_with_estimates', () => {
  assert.deepEqual(read({ 'free-share': '30' }), {
    kind: 'ready',
    isSwitchingCostEstimated: true,
    input: {
      balanceWon: 300_000_000,
      ratePercent: 4.98,
      method: 'equal-payment',
      loanDate: '2025-12-27',
      termYears: 30,
      feeRatePercent: 0.55,
      originalAmountWon: 304_508_842,
      freeRepaymentPercent: 30,
      newRatePercent: 4.48,
      switchingCostsWon: 629_000,
      asOf: TODAY,
    },
  });
});

test('entered_optional_amounts_replace_the_estimates', () => {
  const { input, isSwitchingCostEstimated } = read({
    'free-share': '10',
    original: '320,000,000',
    'switching-cost': '0',
  });

  assert.deepEqual(
    [
      input.originalAmountWon,
      input.switchingCostsWon,
      isSwitchingCostEstimated,
    ],
    [320_000_000, 0, false]
  );
});

test('fields_that_cannot_be_calculated_explain_why', () => {
  const cases = [
    { rate: '25' },
    { 'loan-date': '2026-12-28' },
    { 'loan-date': '2017-06-01', term: '10' },
    { 'free-share': '30', original: '200,000,000' },
  ];

  assert.deepEqual(
    cases.map(changes => read(changes).errors),
    [
      { rate: '0.1~20 사이로 넣어 주세요' },
      { 'loan-date': '오늘보다 늦어요' },
      { term: '1년 넘게 남아야 해요' },
      { original: '남은 대출금보다 적어요' },
    ]
  );
});

test('hidden_original_amount_never_blocks_the_result', () => {
  assert.equal(read({ original: '1' }).kind, 'ready');
});
