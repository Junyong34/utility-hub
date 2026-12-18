import assert from 'node:assert/strict';
import test from 'node:test';

import { listRegionOptions } from '../../housing-region/public.ts';
import {
  DEFAULT_QUICK_CALC_CONDITIONS,
  buildApartmentReportHandoffPayload,
  computeApartmentQuickCalculation,
  findSidoForDistrict,
  resolveDirectInputRegionCode,
} from './quick-calculation.ts';

function makeSampleComplex(overrides = {}) {
  return {
    id: 'kapt-magok-1',
    name: '마곡엠밸리',
    phaseLabel: '7단지',
    districtCode: '11500',
    sidoName: '서울특별시',
    districtName: '강서구',
    legalDong: '마곡동',
    roadAddress: '서울특별시 강서구 마곡서로 133',
    jibunAddress: '서울특별시 강서구 마곡동 742',
    coordinates: { lat: 37.5673, lng: 126.8276, sourceLabel: '도로명주소' },
    coordinateStatus: 'verified',
    isSampleData: false,
    sales: {
      status: 'fresh',
      asOfDate: '2026-12-15',
      sourceLabel: '국토교통부 실거래가',
      exclusiveAreasM2: [84.99],
      records: [],
      excludedCancelledCount: 0,
    },
    managementFee: {
      status: 'fresh',
      referenceMonth: '2026-10',
      sourceLabel: 'K-apt',
      unitLabel: '단지 합계',
      items: [],
      includedItems: [],
      excludedItems: [],
      monthlyEstimatePerHouseholdWon: 235_000,
      canAutoConvert: true,
      note: '',
    },
    facilities: {
      status: 'fresh',
      asOfDate: '2026-12-15',
      sourceLabel: 'K-apt',
      items: [],
    },
    ...overrides,
  };
}

test('findSidoForDistrict_returns_matching_sido_or_default_when_district_code_given', () => {
  const regionOptions = listRegionOptions();

  assert.equal(findSidoForDistrict('11500', regionOptions), '11');
  assert.equal(findSidoForDistrict('28185', regionOptions), '28');
  assert.equal(
    findSidoForDistrict('99999', regionOptions),
    regionOptions[0]?.code ?? '11'
  );
});

test('computeApartmentQuickCalculation_returns_identical_numbers_when_same_inputs_given_in_complex_and_direct_modes', () => {
  const complex = makeSampleComplex({
    districtCode: '11500',
    managementFee: {
      status: 'missing',
      referenceMonth: null,
      sourceLabel: 'K-apt',
      unitLabel: '단지 합계',
      items: [],
      includedItems: [],
      excludedItems: [],
      monthlyEstimatePerHouseholdWon: null,
      canAutoConvert: false,
      note: '',
    },
  });

  const conditions = {
    ...DEFAULT_QUICK_CALC_CONDITIONS,
    ownedHouseCount: 0,
    reliefType: 'first-time',
    desiredLoanWon: 500_000_000,
    annualRateText: '4.2',
    termYears: 30,
    repaymentMethod: 'equal-payment',
  };

  const complexCalc = computeApartmentQuickCalculation({
    directInputMode: false,
    selectedDetail: complex,
    isLoadingDetail: false,
    detailError: null,
    manualRegionCode: '11500',
    selectedAreaM2: 84.99,
    purchasePriceWon: 1_200_000_000,
    conditions,
  });

  const directCalc = computeApartmentQuickCalculation({
    directInputMode: true,
    selectedDetail: null,
    isLoadingDetail: false,
    detailError: null,
    manualRegionCode: '11500',
    selectedAreaM2: 84.99,
    purchasePriceWon: 1_200_000_000,
    conditions,
  });

  assert.equal(complexCalc.canCalculate, true);
  assert.equal(directCalc.canCalculate, true);
  assert.equal(complexCalc.activeRegionCode, directCalc.activeRegionCode);
  assert.equal(
    complexCalc.quickAcquisitionCosts,
    directCalc.quickAcquisitionCosts
  );
  assert.equal(
    complexCalc.quickFundsResult?.minRequiredCash,
    directCalc.quickFundsResult?.minRequiredCash
  );
  assert.equal(
    complexCalc.quickLoanResult?.monthlyPayment,
    directCalc.quickLoanResult?.monthlyPayment
  );
  assert.deepEqual(complexCalc.preCalcNotices, directCalc.preCalcNotices);
});

test('computeApartmentQuickCalculation_disables_calculation_when_loading_error_or_required_inputs_missing', () => {
  const complex = makeSampleComplex();

  const missingPrice = computeApartmentQuickCalculation({
    directInputMode: false,
    selectedDetail: complex,
    isLoadingDetail: false,
    detailError: null,
    manualRegionCode: '11500',
    selectedAreaM2: 84.99,
    purchasePriceWon: 0,
    conditions: DEFAULT_QUICK_CALC_CONDITIONS,
  });
  assert.equal(missingPrice.canCalculate, false);
  assert.equal(missingPrice.quickFundsResult, null);
  assert.equal(missingPrice.quickAcquisitionCosts, 0);

  const missingArea = computeApartmentQuickCalculation({
    directInputMode: true,
    selectedDetail: null,
    isLoadingDetail: false,
    detailError: null,
    manualRegionCode: '11500',
    selectedAreaM2: null,
    purchasePriceWon: 800_000_000,
    conditions: DEFAULT_QUICK_CALC_CONDITIONS,
  });
  assert.equal(missingArea.canCalculate, false);
  assert.equal(missingArea.quickFundsResult, null);

  const loading = computeApartmentQuickCalculation({
    directInputMode: false,
    selectedDetail: complex,
    isLoadingDetail: true,
    detailError: null,
    manualRegionCode: '11500',
    selectedAreaM2: 84.99,
    purchasePriceWon: 800_000_000,
    conditions: DEFAULT_QUICK_CALC_CONDITIONS,
  });
  assert.equal(loading.canCalculate, false);

  const errored = computeApartmentQuickCalculation({
    directInputMode: false,
    selectedDetail: complex,
    isLoadingDetail: false,
    detailError: '조회 실패',
    manualRegionCode: '11500',
    selectedAreaM2: 84.99,
    purchasePriceWon: 800_000_000,
    conditions: DEFAULT_QUICK_CALC_CONDITIONS,
  });
  assert.equal(errored.canCalculate, false);
});

test('buildApartmentReportHandoffPayload_matches_financial_fields_across_drawer_and_direct_input_modes', () => {
  const complex = makeSampleComplex();
  const sharedConditions = {
    ownedHouseCount: 0,
    reliefType: 'newborn',
    desiredLoanWon: 450_000_000,
    annualRateText: '3.8',
    termYears: 30,
    repaymentMethod: 'equal-principal',
  };

  const drawerCalc = computeApartmentQuickCalculation({
    directInputMode: false,
    selectedDetail: complex,
    isLoadingDetail: false,
    detailError: null,
    manualRegionCode: '11500',
    selectedAreaM2: 84.99,
    purchasePriceWon: 1_100_000_000,
    conditions: sharedConditions,
  });
  const directCalc = computeApartmentQuickCalculation({
    directInputMode: true,
    selectedDetail: null,
    isLoadingDetail: false,
    detailError: null,
    manualRegionCode: '11500',
    selectedAreaM2: 84.99,
    purchasePriceWon: 1_100_000_000,
    conditions: sharedConditions,
  });

  const drawerPayload = buildApartmentReportHandoffPayload({
    searchMode: 'collected',
    directInputMode: false,
    selectedDetail: complex,
    canCalculate: drawerCalc.canCalculate,
    validAreaM2: drawerCalc.validAreaM2,
    activeRegionCode: drawerCalc.activeRegionCode,
    parsedRate: drawerCalc.parsedRate,
    purchasePriceWon: 1_100_000_000,
    priceSourceLabel: '최근 실거래가 (2026-12-01, 전용 84.99㎡)',
    priceModified: false,
    conditions: sharedConditions,
  });

  const directPayload = buildApartmentReportHandoffPayload({
    searchMode: 'collected',
    directInputMode: true,
    selectedDetail: null,
    canCalculate: directCalc.canCalculate,
    validAreaM2: directCalc.validAreaM2,
    activeRegionCode: directCalc.activeRegionCode,
    parsedRate: directCalc.parsedRate,
    purchasePriceWon: 1_100_000_000,
    priceSourceLabel: '',
    priceModified: true,
    conditions: sharedConditions,
  });

  assert.ok(drawerPayload);
  assert.ok(directPayload);
  assert.equal(drawerPayload.complexName, '마곡엠밸리 (7단지)');
  assert.equal(drawerPayload.address, '서울특별시 강서구 마곡서로 133');
  assert.equal(drawerPayload.estimatedMonthlyManagementFeeWon, 235_000);
  assert.equal(drawerPayload.managementFeeReferenceMonth, '2026-10');
  assert.equal(drawerPayload.managementFeeStatus, 'fresh');

  assert.equal(directPayload.complexName, undefined);
  assert.equal(directPayload.address, undefined);
  assert.equal(directPayload.estimatedMonthlyManagementFeeWon, undefined);
  assert.equal(directPayload.priceSourceLabel, '직접 입력한 매수 희망가');

  for (const key of [
    'regionCode',
    'exclusiveAreaM2',
    'purchasePriceWon',
    'isSampleData',
    'ownedHouseCount',
    'isFirstTime',
    'acquisitionTaxReliefType',
    'desiredLoanWon',
    'annualRate',
    'termMonths',
    'repaymentMethod',
  ]) {
    assert.equal(drawerPayload[key], directPayload[key]);
  }
});

test('resolveDirectInputRegionCode_uses_confirmed_district_unless_manual_override_exists', () => {
  assert.equal(
    resolveDirectInputRegionCode({
      confirmedDistrictCode: '41570',
      manualOverrideRegionCode: null,
    }),
    '41570'
  );
  assert.equal(
    resolveDirectInputRegionCode({
      confirmedDistrictCode: '41570',
      manualOverrideRegionCode: '26350',
    }),
    '26350'
  );
  assert.equal(
    resolveDirectInputRegionCode({
      confirmedDistrictCode: '41210',
      manualOverrideRegionCode: null,
    }),
    '41210'
  );
});
