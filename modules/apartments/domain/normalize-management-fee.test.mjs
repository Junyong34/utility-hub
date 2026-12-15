import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildRecentManagementFeeMonths,
  normalizeComplexManagementFee,
} from './normalize-management-fee.ts';

test('buildRecentManagementFeeMonths starts 2 months behind KST current month to account for K-apt disclosure delay', () => {
  assert.deepEqual(
    buildRecentManagementFeeMonths(new Date('2026-12-15T06:00:00Z'), 2),
    ['202610', '202609']
  );

  assert.deepEqual(
    buildRecentManagementFeeMonths(new Date('2026-01-10T06:00:00Z'), 2),
    ['202511', '202510']
  );
});

test('normalizeComplexManagementFee computes simple per-household reference without setting canAutoConvert=true', () => {
  const result = normalizeComplexManagementFee({
    billingMonth: '202610',
    households: 1000,
    commonCharges: {
      kaptCode: 'A1001',
      billingMonth: '202610',
      items: [
        { itemKey: 'labor', label: '인건비', amountWon: 60_000_000 },
        { itemKey: 'cleaning', label: '청소비', amountWon: 40_000_000 },
      ],
      totalWon: 100_000_000,
      missingItemLabels: [],
    },
    usageCharges: {
      kaptCode: 'A1001',
      billingMonth: '202610',
      items: [
        {
          itemKey: 'electricity',
          label: '전기료',
          commonWon: 10_000_000,
          privateWon: 40_000_000,
          totalWon: 50_000_000,
        },
      ],
      totalWon: 50_000_000,
      missingItemLabels: [],
    },
    repairReserve: {
      kaptCode: 'A1001',
      billingMonth: '202610',
      monthlyLevyWon: 20_000_000,
    },
  });

  assert.equal(result.status, 'fresh');
  assert.equal(result.referenceMonth, '2026-10');
  assert.equal(result.canAutoConvert, false);
  assert.equal(result.monthlyEstimatePerHouseholdWon, 170_000);
  assert.equal(result.items.length, 3);
  assert.equal(result.items[0].amountWon, 100_000);
  assert.equal(result.items[1].amountWon, 50_000);
  assert.equal(result.items[2].amountWon, 20_000);
  assert.ok(result.items[0].note?.includes('100,000,000원'));
  assert.ok(result.items[0].note?.includes('1,000세대'));
  assert.ok(result.note.includes('중복 합산'));
});

test('normalizeComplexManagementFee marks partial when D5 or sub-items are missing, and missing when all are absent', () => {
  const partial = normalizeComplexManagementFee({
    billingMonth: '202610',
    households: 500,
    commonCharges: {
      kaptCode: 'A1001',
      billingMonth: '202610',
      items: [{ itemKey: 'labor', label: '인건비', amountWon: 50_000_000 }],
      totalWon: 50_000_000,
      missingItemLabels: ['소독비'],
    },
    usageCharges: null,
    repairReserve: {
      kaptCode: 'A1001',
      billingMonth: '202610',
      monthlyLevyWon: 10_000_000,
    },
  });

  assert.equal(partial.status, 'partial');
  assert.equal(partial.canAutoConvert, false);
  assert.equal(partial.monthlyEstimatePerHouseholdWon, 120_000);
  assert.equal(partial.items[1].amountWon, null);
  assert.ok(partial.excludedItems.some(item => item.includes('개별사용료')));
  assert.ok(partial.excludedItems.some(item => item.includes('소독비')));

  const missing = normalizeComplexManagementFee({
    billingMonth: '202610',
    households: 500,
    commonCharges: null,
    usageCharges: null,
    repairReserve: null,
  });

  assert.equal(missing.status, 'missing');
  assert.equal(missing.referenceMonth, null);
  assert.deepEqual(missing.items, []);
  assert.equal(missing.monthlyEstimatePerHouseholdWon, null);
});

test('normalizeComplexManagementFee keeps complex totals and null per-household estimate when households count is unavailable', () => {
  const result = normalizeComplexManagementFee({
    billingMonth: '202610',
    households: undefined,
    commonCharges: {
      kaptCode: 'A1001',
      billingMonth: '202610',
      items: [{ itemKey: 'labor', label: '인건비', amountWon: 30_000_000 }],
      totalWon: 30_000_000,
      missingItemLabels: [],
    },
    usageCharges: null,
    repairReserve: null,
  });

  assert.equal(result.status, 'partial');
  assert.equal(result.monthlyEstimatePerHouseholdWon, null);
  assert.equal(result.items[0].amountWon, 30_000_000);
  assert.equal(result.items[0].unit, '월 · 단지 전체');
});
