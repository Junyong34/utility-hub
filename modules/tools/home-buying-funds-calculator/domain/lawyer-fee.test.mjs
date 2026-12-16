import assert from 'node:assert/strict';
import test from 'node:test';

import { calculateLawyerFee, calculateLawyerFeeBreakdown } from '../public.ts';

test('매매가가 0 이하이거나 유한하지 않으면 법무사 비용은 0원이다', () => {
  for (const price of [0, -100_000_000, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.deepEqual(calculateLawyerFeeBreakdown(price), {
      baseFee: 0,
      agencyFee: 0,
      vat: 0,
      courtStampFee: 0,
      totalFee: 0,
    });
    assert.equal(calculateLawyerFee(price), 0);
  }
});

test('대한법무사협회 소유권이전등기 보수기준 구간 경계값과 상세 내역을 계산한다', () => {
  const cases = [
    [
      50_000_000,
      {
        baseFee: 210_000,
        agencyFee: 150_000,
        vat: 36_000,
        courtStampFee: 15_000,
        totalFee: 411_000,
      },
    ],
    [
      100_000_000,
      {
        baseFee: 260_000,
        agencyFee: 150_000,
        vat: 41_000,
        courtStampFee: 15_000,
        totalFee: 466_000,
      },
    ],
    [
      300_000_000,
      {
        baseFee: 440_000,
        agencyFee: 150_000,
        vat: 59_000,
        courtStampFee: 15_000,
        totalFee: 664_000,
      },
    ],
    [
      500_000_000,
      {
        baseFee: 600_000,
        agencyFee: 150_000,
        vat: 75_000,
        courtStampFee: 15_000,
        totalFee: 840_000,
      },
    ],
    [
      600_000_000,
      {
        baseFee: 670_000,
        agencyFee: 150_000,
        vat: 82_000,
        courtStampFee: 15_000,
        totalFee: 917_000,
      },
    ],
    [
      1_000_000_000,
      {
        baseFee: 950_000,
        agencyFee: 150_000,
        vat: 110_000,
        courtStampFee: 15_000,
        totalFee: 1_225_000,
      },
    ],
    [
      1_500_000_000,
      {
        baseFee: 1_200_000,
        agencyFee: 150_000,
        vat: 135_000,
        courtStampFee: 15_000,
        totalFee: 1_500_000,
      },
    ],
    [
      2_000_000_000,
      {
        baseFee: 1_450_000,
        agencyFee: 150_000,
        vat: 160_000,
        courtStampFee: 15_000,
        totalFee: 1_775_000,
      },
    ],
    [
      20_000_000_001,
      {
        baseFee: 8_650_000,
        agencyFee: 150_000,
        vat: 880_000,
        courtStampFee: 15_000,
        totalFee: 9_695_000,
      },
    ],
  ];

  for (const [price, expected] of cases) {
    assert.deepEqual(calculateLawyerFeeBreakdown(price), expected);
    assert.equal(calculateLawyerFee(price), expected.totalFee);
  }
});
