import assert from 'node:assert/strict';
import test from 'node:test';

import {
  PURCHASE_POLICY_REGISTRY,
  evaluatePolicyScope,
} from './policy-scope.ts';

test('policy registry separates explicit end dates from internal review dates and covers 4 policy domains', () => {
  const ids = PURCHASE_POLICY_REGISTRY.map(entry => entry.id).sort();
  assert.deepEqual(ids, ['acquisition-tax', 'dsr', 'ltv', 'price-cap']);

  for (const entry of PURCHASE_POLICY_REGISTRY) {
    assert.ok(entry.name.length > 0);
    assert.ok(entry.sources.length > 0);
    assert.match(entry.effectiveFrom, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(entry.verifiedAt, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(entry.nextReviewDate, /^\d{4}-\d{2}-\d{2}$/);
    if (entry.explicitEndDate !== null) {
      assert.match(entry.explicitEndDate, /^\d{4}-\d{2}-\d{2}$/);
    }
  }
});

test('evaluatePolicyScope allows mortgage limit judgment on 2026-12-15 and 2026-12-31 for no-house buyer', () => {
  for (const date of ['2026-12-15', '2026-12-31']) {
    const scope = evaluatePolicyScope({
      applicationDate: date,
      regionCode: '28185',
      ownedHouseCount: 0,
    });

    assert.equal(scope.dsrStatus, 'verified');
    assert.equal(scope.canJudgeMortgageLimit, true);
    assert.equal(scope.canShowManualRepayment, true);
    assert.equal(scope.mortgageLimitHoldReason, null);
  }
});

test('evaluatePolicyScope withholds mortgage limit judgment on 2027-01-01 while keeping manual repayment available', () => {
  const scope = evaluatePolicyScope({
    applicationDate: '2027-01-01',
    regionCode: '28185',
    ownedHouseCount: 0,
  });

  assert.equal(scope.dsrStatus, 'needs-verification');
  assert.equal(scope.canJudgeMortgageLimit, false);
  assert.equal(scope.canShowManualRepayment, true);
  assert.match(scope.dsrNotice ?? '', /확인 중/);
  assert.ok(scope.mortgageLimitHoldReason !== null);
});

test('evaluatePolicyScope holds mortgage limit judgment for capital-area multi-house buyers until disposal rules are verified', () => {
  const scope = evaluatePolicyScope({
    applicationDate: '2026-12-15',
    regionCode: '28185',
    ownedHouseCount: 1,
  });

  assert.equal(scope.dsrStatus, 'verified');
  assert.equal(scope.canJudgeMortgageLimit, false);
  assert.equal(scope.canShowManualRepayment, true);
  assert.match(scope.mortgageLimitHoldReason ?? '', /수도권|처분/);
});

test('evaluatePolicyScope does not treat internal nextReviewDate as statutory expiration', () => {
  const scope = evaluatePolicyScope({
    applicationDate: '2026-12-20',
    regionCode: '28185',
    ownedHouseCount: 0,
  });

  assert.equal(scope.dsrStatus, 'verified');
  assert.equal(scope.canJudgeMortgageLimit, true);
});
