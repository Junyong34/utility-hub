import assert from 'node:assert/strict';
import test from 'node:test';

import { calculateHomeBuyingFunds, resolvePurchasePrice } from '../public.ts';

function createInput(overrides = {}) {
  return {
    purchaseType: 'resale',
    salePrice: 500_000_000,
    balconyExtensionFee: 0,
    optionFee: 0,
    loanAmount: 300_000_000,
    currentCash: 200_000_000,
    downPaymentRatio: 10,
    hasDefenseFund: false,
    hasDownPaymentPaid: false,
    isAdjustedArea: false,
    houseCount: 0,
    isOver85m2: false,
    isFirstTime: false,
    isTempTwoHouse: false,
    standardPrice: 0,
    regionalType: 'seoul',
    brokerageFeePreset: 'auto',
    lawyerFeePreset: 'auto',
    cleaningFeePreset: 'none',
    movingFeePreset: 'small',
    interiorFeePreset: 'none',
    contingencyRatio: 0,
    ...overrides,
  };
}

test('purchase_price_sums_base_balcony_and_option_for_presale_only', () => {
  assert.deepEqual(
    resolvePurchasePrice({
      purchaseType: 'presale',
      salePrice: 500_000_000,
      balconyExtensionFee: 15_000_000,
      optionFee: 10_000_000,
    }),
    {
      purchaseType: 'presale',
      isPresale: true,
      basePrice: 500_000_000,
      balconyExtensionFee: 15_000_000,
      optionFee: 10_000_000,
      totalPrice: 525_000_000,
    }
  );

  assert.deepEqual(
    resolvePurchasePrice({
      purchaseType: 'resale',
      salePrice: 500_000_000,
      balconyExtensionFee: 15_000_000,
      optionFee: 10_000_000,
    }),
    {
      purchaseType: 'resale',
      isPresale: false,
      basePrice: 500_000_000,
      balconyExtensionFee: 0,
      optionFee: 0,
      totalPrice: 500_000_000,
    }
  );
});

test('presale_sets_auto_brokerage_fee_to_zero_and_calculates_tax_on_total_price', () => {
  const result = calculateHomeBuyingFunds(
    createInput({
      purchaseType: 'presale',
      salePrice: 500_000_000,
      balconyExtensionFee: 15_000_000,
      optionFee: 10_000_000,
      brokerageFeePreset: 'auto',
    })
  );

  const brokerage = result.breakdown.find(item => item.id === 'brokerage-fee');
  const acquisitionTax = result.breakdown.find(
    item => item.id === 'acquisition-tax'
  );
  const downPayment = result.breakdown.find(item => item.id === 'down-payment');
  const balance = result.breakdown.find(item => item.id === 'balance');

  // 분양 아파트 자동 중개보수는 0원
  assert.equal(brokerage?.amount, 0);
  // 5.25억(6억 이하) 취득세 1% = 5,250,000원
  assert.equal(acquisitionTax?.amount, 5_250_000);
  // 총 분양가(5.25억) - 대출(3억) = 2.25억
  assert.equal(
    (downPayment?.amount ?? 0) + (balance?.amount ?? 0),
    225_000_000
  );
});

test('presale_respects_manual_brokerage_fee_when_user_enters_one', () => {
  const result = calculateHomeBuyingFunds(
    createInput({
      purchaseType: 'presale',
      salePrice: 500_000_000,
      balconyExtensionFee: 10_000_000,
      optionFee: 5_000_000,
      brokerageFeePreset: 'manual',
      manualBrokerageFee: 1_800_000,
    })
  );

  const brokerage = result.breakdown.find(item => item.id === 'brokerage-fee');
  assert.equal(brokerage?.amount, 1_800_000);
  assert.equal(brokerage?.calculationMode, 'manual');
});
