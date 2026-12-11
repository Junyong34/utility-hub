import assert from 'node:assert/strict';
import test from 'node:test';

import { calculateBrokerageFee } from '../../home-buying-funds-calculator/public.ts';
import {
  calculateBrokerageSummary,
  describeBrokerageCalculation,
  describeMonthlyConversion,
} from '../public.ts';

test('매매 중개보수와 부가세는 과세 유형에 따라 정확히 계산된다', () => {
  const saleCore = calculateBrokerageFee({
    dealType: 'sale',
    amount: 500_000_000,
  });

  const general = calculateBrokerageSummary({
    dealType: 'sale',
    amount: 500_000_000,
    taxType: 'general',
  });
  assert.equal(general.status, 'ok');
  assert.equal(general.fee, saleCore.fee);
  assert.equal(general.ratePercent, 0.4);
  assert.equal(general.limit, null);
  assert.equal(general.vatAmount, 200_000);
  assert.equal(general.totalWithVat, 2_200_000);
  assert.equal(general.monthlyConversion, null);

  const simplified = calculateBrokerageSummary({
    dealType: 'sale',
    amount: 500_000_000,
    taxType: 'simplified',
  });
  assert.equal(simplified.status, 'ok');
  assert.equal(simplified.vatAmount, 0);
  assert.equal(simplified.totalWithVat, 2_000_000);

  const unknown = calculateBrokerageSummary({
    dealType: 'sale',
    amount: 500_000_000,
    taxType: 'unknown',
  });
  assert.equal(unknown.status, 'ok');
  assert.equal(unknown.vatAmount, 0);
  assert.equal(unknown.vatMaxAmount, 200_000);
  assert.equal(unknown.totalWithVat, 2_000_000);
  assert.equal(unknown.maxTotalWithVat, 2_200_000);
});

test('전세 중개보수는 구간 한도가 적용되면 한도 초과 여부를 함께 표시한다', () => {
  const capped = calculateBrokerageSummary({
    dealType: 'jeonse',
    amount: 90_000_000,
    taxType: 'general',
  });

  assert.equal(capped.status, 'ok');
  assert.equal(capped.ratePercent, 0.4);
  assert.equal(capped.limit, 300_000);
  assert.equal(capped.fee, 300_000);
  assert.equal(capped.isLimitApplied, true);
  assert.equal(capped.vatAmount, 30_000);
  assert.equal(capped.totalWithVat, 330_000);
  assert.match(describeBrokerageCalculation(capped), /구간 한도 30만원 적용/);
});

test('월세 중개보수는 5천만원 미만 ×70과 이상 ×100 환산 과정 1줄을 제공한다', () => {
  const lowMonthly = calculateBrokerageSummary({
    dealType: 'monthly',
    deposit: 10_000_000,
    monthlyRent: 350_000,
    taxType: 'general',
  });

  assert.equal(lowMonthly.status, 'ok');
  assert.equal(lowMonthly.monthlyConversion?.multiplier, 70);
  assert.equal(lowMonthly.monthlyConversion?.firstPass, 45_000_000);
  assert.equal(lowMonthly.baseAmount, 34_500_000);
  assert.equal(lowMonthly.ratePercent, 0.5);
  assert.equal(lowMonthly.limit, 200_000);
  assert.equal(lowMonthly.fee, 172_500);
  assert.equal(lowMonthly.vatAmount, 17_250);
  assert.equal(lowMonthly.totalWithVat, 189_750);
  assert.equal(
    describeMonthlyConversion(lowMonthly.monthlyConversion),
    '보증금 1,000만원 + (월세 35만원 × 100) = 4,500만원이 5,000만원 미만이라 70배를 적용해 환산 거래금액 3,450만원입니다.'
  );

  const boundaryMonthly = calculateBrokerageSummary({
    dealType: 'monthly',
    deposit: 10_000_000,
    monthlyRent: 400_000,
    taxType: 'simplified',
  });

  assert.equal(boundaryMonthly.status, 'ok');
  assert.equal(boundaryMonthly.monthlyConversion?.multiplier, 100);
  assert.equal(boundaryMonthly.baseAmount, 50_000_000);
  assert.equal(boundaryMonthly.ratePercent, 0.4);
  assert.equal(boundaryMonthly.fee, 200_000);
  assert.equal(
    describeMonthlyConversion(boundaryMonthly.monthlyConversion),
    '보증금 1,000만원 + (월세 40만원 × 100) = 환산 거래금액 5,000만원입니다.'
  );
});

test('월세에서 보증금이 비어 있어도 0원으로 계산하고, 필수 금액이 비거나 0 이하이면 invalid를 반환한다', () => {
  const zeroDepositMonthly = calculateBrokerageSummary({
    dealType: 'monthly',
    deposit: null,
    monthlyRent: 500_000,
    taxType: 'simplified',
  });
  assert.equal(zeroDepositMonthly.status, 'ok');
  assert.equal(zeroDepositMonthly.baseAmount, 50_000_000);
  assert.equal(zeroDepositMonthly.fee, 200_000);

  assert.deepEqual(
    calculateBrokerageSummary({
      dealType: 'sale',
      amount: null,
      taxType: 'general',
    }),
    { status: 'invalid', field: 'amount', message: '매매가를 입력해 주세요.' }
  );
  assert.deepEqual(
    calculateBrokerageSummary({
      dealType: 'jeonse',
      amount: 0,
      taxType: 'general',
    }),
    {
      status: 'invalid',
      field: 'amount',
      message: '전세 보증금을 입력해 주세요.',
    }
  );
  assert.deepEqual(
    calculateBrokerageSummary({
      dealType: 'monthly',
      deposit: 10_000_000,
      monthlyRent: null,
      taxType: 'general',
    }),
    {
      status: 'invalid',
      field: 'monthlyRent',
      message: '월세를 입력해 주세요.',
    }
  );
});
