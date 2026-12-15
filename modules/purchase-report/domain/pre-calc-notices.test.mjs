import assert from 'node:assert/strict';
import test from 'node:test';

import { buildPreCalcNotices } from './pre-calc-notices.ts';

test('emits all four pre-calculation notices when collateral, policy date, inflow timing, and cost estimates are unconfirmed', () => {
  const notices = buildPreCalcNotices({
    collateralConfirmed: false,
    loanRateConfirmed: false,
    canJudgeMortgageLimit: false,
    expectedInflowWon: 100_000_000,
    inflowTiming: 'same-day-unknown',
    managementFeeSource: 'estimated',
    moveInCostsEstimated: true,
  });

  assert.deepEqual(
    notices.map(notice => notice.id),
    ['collateral-and-rate', 'policy-scope', 'inflow-timing', 'estimated-costs']
  );
  assert.match(notices[0].message, /담보평가액과 적용 금리/);
  assert.match(notices[1].message, /대출 기준을 확인 중/);
  assert.match(notices[2].message, /입금 시간/);
  assert.match(notices[3].message, /계절별 사용량과 공사 견적/);
});

test('emits no notices when all external variables and policy dates are confirmed', () => {
  const notices = buildPreCalcNotices({
    collateralConfirmed: true,
    loanRateConfirmed: true,
    canJudgeMortgageLimit: true,
    expectedInflowWon: 0,
    inflowTiming: 'before-balance',
    managementFeeSource: 'bill',
    moveInCostsEstimated: false,
  });

  assert.deepEqual(notices, []);
});

test('skips inflow notice when expected inflow is zero even if timing is same-day-unknown', () => {
  const notices = buildPreCalcNotices({
    collateralConfirmed: true,
    loanRateConfirmed: true,
    canJudgeMortgageLimit: true,
    expectedInflowWon: 0,
    inflowTiming: 'same-day-unknown',
    managementFeeSource: 'bill',
    moveInCostsEstimated: false,
  });

  assert.deepEqual(notices, []);
});
