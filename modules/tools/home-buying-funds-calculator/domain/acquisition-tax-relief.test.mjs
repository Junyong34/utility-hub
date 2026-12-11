import assert from 'node:assert/strict';
import test from 'node:test';

import {
  calculateAcquisitionTax,
  calculateHomeBuyingFunds,
  resolveAcquisitionTaxRelief,
} from '../public.ts';

function createInput(overrides = {}) {
  return {
    purchaseType: 'resale',
    salePrice: 800_000_000,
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
    contingencyRatio: 5,
    ...overrides,
  };
}

test('newborn_relief_deducts_up_to_5m_for_eligible_households_and_preserves_education_tax_base', () => {
  // 8억 무주택 출산가구: 표준세율 2.33% = 18,640,000원 → 500만원 공제 = 13,640,000원
  // 지방교육세는 감면 전 산출세액 기준 10% = 1,864,000원 유지
  const result = calculateHomeBuyingFunds(
    createInput({
      salePrice: 800_000_000,
      houseCount: 0,
      acquisitionTaxReliefType: 'newborn',
    })
  );

  assert.equal(
    result.breakdown.find(item => item.id === 'acquisition-tax')?.amount,
    13_640_000
  );
  assert.equal(
    result.breakdown.find(item => item.id === 'local-education-tax')?.amount,
    1_864_000
  );
});

test('newborn_relief_exempts_acquisition_tax_when_tax_is_5m_or_less', () => {
  // 5억 주택: 표준세율 1% = 5,000,000원 → 출산가구 500만원 한도 내 전액 면제
  const tax = calculateAcquisitionTax(
    createInput({
      salePrice: 500_000_000,
      // houseCount는 현재 보유 주택 수: 1주택 보유자는 일시적 2주택일 때만 1가구 1주택이다.
      houseCount: 1,
      isTempTwoHouse: true,
      acquisitionTaxReliefType: 'newborn',
    })
  );

  assert.equal(tax, 0);
});

test('newborn_relief_is_ineligible_above_12_billion_or_for_multi_home_owners', () => {
  const overCap = resolveAcquisitionTaxRelief(
    createInput({
      salePrice: 1_300_000_000,
      houseCount: 0,
      acquisitionTaxReliefType: 'newborn',
    })
  );
  const twoHomes = resolveAcquisitionTaxRelief(
    createInput({
      salePrice: 800_000_000,
      houseCount: 2,
      acquisitionTaxReliefType: 'newborn',
    })
  );

  assert.equal(overCap.eligible, false);
  assert.equal(overCap.appliedDeduction, 0);
  assert.equal(twoHomes.eligible, false);
  assert.equal(twoHomes.appliedDeduction, 0);
});

test('manual_relief_deducts_user_entered_amount_clamped_at_zero', () => {
  const deducted = calculateAcquisitionTax(
    createInput({
      salePrice: 800_000_000,
      acquisitionTaxReliefType: 'manual',
      manualAcquisitionTaxRelief: 3_000_000,
    })
  );
  const clamped = calculateAcquisitionTax(
    createInput({
      salePrice: 500_000_000,
      acquisitionTaxReliefType: 'manual',
      manualAcquisitionTaxRelief: 10_000_000,
    })
  );

  assert.equal(deducted, 15_640_000);
  assert.equal(clamped, 0);
});
