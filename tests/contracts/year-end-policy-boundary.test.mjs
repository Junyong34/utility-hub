import assert from 'node:assert/strict';
import test from 'node:test';

import { getDsrPolicyFor } from '../../modules/tools/dsr-calculator/public.ts';
import { evaluatePurchasePolicyLoans } from '../../modules/tools/purchase-policy-loan-eligibility/public.ts';
import { evaluateJeonsePolicyLoans } from '../../modules/tools/jeonse-policy-loan-eligibility/public.ts';
import {
  calculateScore,
  SCORE_POLICY,
} from '../../modules/tools/subscription-score-calculator/public.ts';
import {
  checkPriority,
  PRIORITY_POLICY,
} from '../../modules/tools/subscription-priority-checker/public.ts';
import {
  calculateCapitalGainsTax,
  CAPITAL_GAINS_TAX_POLICY,
} from '../../modules/tools/capital-gains-tax-calculator/public.ts';
import {
  calculateHoldingTax,
  HOLDING_TAX_POLICY,
} from '../../modules/tools/holding-tax-calculator/public.ts';
import {
  calculateGiftTax,
  GIFT_TAX_POLICY,
} from '../../modules/tools/gift-tax-calculator/public.ts';
import {
  calculateInheritanceTax,
  INHERITANCE_TAX_POLICY,
} from '../../modules/tools/inheritance-tax-calculator/public.ts';

test('year_end_policy_boundaries_distinguish_2026_12_31_and_2027_01_01', () => {
  // 1. DSR
  const dsrEnd = getDsrPolicyFor('2026-12-31');
  const dsrNext = getDsrPolicyFor('2027-01-01');
  assert.equal(dsrEnd.isOutdated, false);
  assert.equal(dsrNext.isOutdated, false);
  assert.equal(dsrNext.effectiveTo, '2027-06-30');
  assert.equal(getDsrPolicyFor('2027-07-01').isOutdated, true);

  // 2. 주택구입 정책대출
  const purchaseBase = {
    applicationDate: '2026-12-31',
    age: 34,
    maritalStatus: 'married',
    headType: 'head',
    childCount: 0,
    firstHome: false,
    newborn: false,
    annualIncome: 60_000_000,
    applicantIncome: null,
    netAssets: 539_000_000,
    householdHomes: 0,
    coupleHomes: 0,
    existingLoans: 'none',
    location: 'capital',
    floorArea: 85,
    assessedPrice: 500_000_000,
    hfHighestPrice: 500_000_000,
  };
  const purchaseAssetsAt = applicationDate =>
    evaluatePurchasePolicyLoans({ ...purchaseBase, applicationDate })
      .products.find(product => product.id === 'didimdol')
      .checks.find(check => check.id === 'assets').status;
  assert.equal(purchaseAssetsAt('2026-12-31'), 'unmet');
  assert.equal(purchaseAssetsAt('2027-01-01'), 'met');

  // 3. 전세 정책대출
  const jeonseBase = {
    applicationDate: '2026-12-31',
    age: 28,
    headType: 'head',
    maritalStatus: 'married',
    childCount: 0,
    recentChild: false,
    relocationSupport: false,
    annualIncome: 50_000_000,
    applicantIncome: null,
    applicantIsTenant: null,
    netAssets: 374_000_000,
    householdHomes: 0,
    existingLoans: 'none',
    region: 'capital',
    ruralHousing: false,
    floorArea: 85,
    deposit: 300_000_000,
    leasePaid: true,
    lease: { kind: 'new', balanceDate: '2026-11-01', moveInDate: '2026-10-15' },
  };
  const jeonseAssetsAt = applicationDate =>
    evaluateJeonsePolicyLoans({ ...jeonseBase, applicationDate })
      .products.find(product => product.id === 'standard')
      .checks.find(check => check.id === 'assets').status;
  assert.equal(jeonseAssetsAt('2026-12-31'), 'unmet');
  assert.equal(jeonseAssetsAt('2027-01-01'), 'met');

  // 4. 청약 가점
  const scoreBase = {
    notice: '2027-06-30',
    birth: '1998-12-15',
    joined: '2026-06-13',
    married: null,
    sold: null,
    spouse: null,
    parents: 0,
    young: 0,
    older: 0,
  };
  assert.equal(SCORE_POLICY.through, '2027-06-30');
  assert.equal(calculateScore(scoreBase).kind, 'scored');
  assert.equal(
    calculateScore({ ...scoreBase, notice: '2027-07-01' }).kind,
    'unsupported'
  );

  // 5. 청약 1순위
  const priorityBase = {
    notice: '2027-06-30',
    joined: '2024-12-13',
    account: 'combined',
    payments: 24,
    deposit: 3_000_000,
    address: '11110',
    district: '11110',
    designation: 'auto',
    area: 85,
    head: true,
    homes: 0,
    won: false,
    nextPayment: null,
  };
  assert.equal(PRIORITY_POLICY.through, '2027-06-30');
  assert.equal(checkPriority(priorityBase).kind, 'evaluated');
  assert.equal(
    checkPriority({ ...priorityBase, notice: '2027-07-01' }).kind,
    'unsupported'
  );

  // 6. 양도소득세
  const cgtBase = {
    type: 'ordinary',
    bought: '2016-12-01',
    sold: '2027-12-31',
    purchase: 800_000_000,
    price: 1_500_000_000,
    expenses: 20_000_000,
    residence: 5,
    homes: 1,
    regulatedAtPurchase: false,
    regulatedAtSale: false,
  };
  assert.equal(CAPITAL_GAINS_TAX_POLICY.through, '2027-12-31');
  assert.equal(calculateCapitalGainsTax(cgtBase).kind, 'calculated');
  assert.equal(
    calculateCapitalGainsTax({ ...cgtBase, sold: '2028-01-01' }).kind,
    'unsupported'
  );

  // 7. 보유세 (2026 세액 계산 vs 2027 일정 분리)
  assert.equal(HOLDING_TAX_POLICY.through, '2026-12-31');
  assert.equal(
    calculateHoldingTax({ assessmentDate: '2027-06-01' }).kind,
    'schedule'
  );

  // 8. 증여세
  const giftBase = {
    date: '2026-12-31',
    relationship: 'parent',
    minor: false,
    amount: 300_000_000,
    debt: 0,
    special: false,
    history: [],
    previousTax: 0,
  };
  assert.equal(GIFT_TAX_POLICY.through, '2026-12-31');
  assert.equal(calculateGiftTax(giftBase).kind, 'calculated');
  assert.equal(
    calculateGiftTax({ ...giftBase, date: '2027-01-01' }).kind,
    'unsupported'
  );

  // 9. 상속세
  const inheritBase = {
    date: '2026-12-31',
    scope: 'ordinary',
    children: 1,
    spouse: 'joint',
    spouseAmount: 400_000_000,
    estate: 1_505_000_000,
    debt: 0,
    funeral: 0,
    burial: 0,
    netFinancial: 0,
    home: 'none',
    homeAmount: 0,
    gift: 'none',
    giftAmount: 0,
    giftDeducted: 0,
    giftTax: 0,
  };
  assert.equal(INHERITANCE_TAX_POLICY.through, '2026-12-31');
  assert.equal(calculateInheritanceTax(inheritBase).kind, 'estimated');
  assert.equal(
    calculateInheritanceTax({ ...inheritBase, date: '2027-01-01' }).kind,
    'unsupported'
  );
});
