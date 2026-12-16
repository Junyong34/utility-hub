import assert from 'node:assert/strict';
import test from 'node:test';

import { calculateHomeBuyingFunds, summarizePaidAmounts } from '../public.ts';

function createInput(overrides = {}) {
  return {
    salePrice: 500_000_000,
    loanAmount: 300_000_000,
    currentCash: 100_000_000,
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
    brokerageFeePreset: 'manual',
    lawyerFeePreset: 'manual',
    cleaningFeePreset: 'none',
    movingFeePreset: 'manual',
    interiorFeePreset: 'none',
    manualAcquisitionTax: 5_000_000,
    manualLocalEducationTax: 500_000,
    manualRuralSpecialTax: 0,
    manualRegistrationTax: 0,
    manualNationalHousingBond: 0,
    manualBrokerageFee: 2_000_000,
    manualLawyerFee: 500_000,
    manualManagementDeposit: 0,
    manualMovingFee: 1_000_000,
    contingencyRatio: 0,
    ...overrides,
  };
}

test('paid_amounts_sums_down_payment_option_and_interim_installments', () => {
  const summary = summarizePaidAmounts({
    salePrice: 500_000_000,
    downPaymentRatio: 10,
    hasDownPaymentPaid: false,
    paidDownPayment: 50_000_000,
    paidOptionAmount: 12_000_000,
    paidInterimPayments: [50_000_000, 50_000_000],
  });

  assert.deepEqual(summary, {
    paidDownPayment: 50_000_000,
    paidOptionAmount: 12_000_000,
    paidInterimPayments: [50_000_000, 50_000_000],
    paidInterimTotal: 100_000_000,
    totalPaidAmount: 162_000_000,
    hasAnyPaidAmount: true,
    usedLegacyDownPaymentFlag: false,
  });
});

test('paid_amounts_falls_back_to_legacy_flag_when_new_fields_are_empty', () => {
  const summary = summarizePaidAmounts({
    salePrice: 500_000_000,
    downPaymentRatio: 10,
    hasDownPaymentPaid: true,
  });

  assert.deepEqual(summary, {
    paidDownPayment: 50_000_000,
    paidOptionAmount: 0,
    paidInterimPayments: [],
    paidInterimTotal: 0,
    totalPaidAmount: 50_000_000,
    hasAnyPaidAmount: true,
    usedLegacyDownPaymentFlag: true,
  });
});

test('paid_amounts_ignores_legacy_flag_once_explicit_paid_amounts_exist', () => {
  const summary = summarizePaidAmounts({
    salePrice: 500_000_000,
    downPaymentRatio: 10,
    hasDownPaymentPaid: true,
    paidDownPayment: 30_000_000,
    paidOptionAmount: 5_000_000,
    paidInterimPayments: [40_000_000],
  });

  assert.deepEqual(summary, {
    paidDownPayment: 30_000_000,
    paidOptionAmount: 5_000_000,
    paidInterimPayments: [40_000_000],
    paidInterimTotal: 40_000_000,
    totalPaidAmount: 75_000_000,
    hasAnyPaidAmount: true,
    usedLegacyDownPaymentFlag: false,
  });
});

test('calculate_home_buying_funds_subtracts_total_paid_amount_from_cash_gap', () => {
  // 매매 현금 2억 + 부대비용 900만 = 총 필요 현금 2억 900만
  // 기납부 1억 1천만(계약금 5천 + 옵션 1천 + 중도금1차 5천) → 앞으로 필요 현금 9,900만
  // 현재 보유 현금 1억 → 여유 현금 +100만
  const result = calculateHomeBuyingFunds(
    createInput({
      currentCash: 100_000_000,
      paidDownPayment: 50_000_000,
      paidOptionAmount: 10_000_000,
      paidInterimPayments: [50_000_000],
    })
  );

  // 세금/부대비용: 취득세 500만 + 지방교육세 50만 + 인지세 22.5만(매매 15만 + 대출 7.5만) + 복비 200만 + 법무사 50만 + 이사 100만 = 922.5만
  // 총 필요 현금 = 2억 922.5만, 기납부 1억 1천만 → 앞으로 필요 현금 9,922.5만, 보유 현금 1억 → cashGap = +77.5만
  assert.equal(result.minRequiredCash, 209_225_000);
  assert.equal(result.cashGap, 775_000);
});
