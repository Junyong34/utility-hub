import assert from 'node:assert/strict';
import test from 'node:test';

import {
  calculateAcquisitionTax,
  calculateCleaningFee,
  calculateHomeBuyingFunds,
  calculateInteriorFee,
  calculateNationalHousingBond,
  sumHomeAcquisitionCosts,
} from '../public.ts';

function createInput(overrides = {}) {
  return {
    salePrice: 0,
    loanAmount: 0,
    currentCash: 0,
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

test('임대수익률에는 취득 관련 항목만 합산하고 매매 원금·대출 인지세·입주비·예비비는 제외한다', () => {
  const result = calculateHomeBuyingFunds(
    createInput({
      salePrice: 300_000_000,
      loanAmount: 100_000_000,
      manualAcquisitionTax: 4_000_000,
      manualLocalEducationTax: 400_000,
      manualRuralSpecialTax: 700_000,
      manualRegistrationTax: 300_000,
      manualNationalHousingBond: 250_000,
      brokerageFeePreset: 'manual',
      manualBrokerageFee: 750_000,
      lawyerFeePreset: 'manual',
      manualLawyerFee: 200_000,
      manualManagementDeposit: 300_000,
      cleaningFeePreset: 'basic',
      interiorFeePreset: 'basic',
    })
  );

  assert.equal(sumHomeAcquisitionCosts(result.breakdown), 6_750_000);
});

test('공개 기본 입력은 현재 105만원의 필요자금을 계산한다', () => {
  const result = calculateHomeBuyingFunds(createInput());

  assert.deepEqual(
    {
      totalRequiredEquity: result.totalRequiredEquity,
      minRequiredCash: result.minRequiredCash,
      recommendedCash: result.recommendedCash,
      cashWithoutLoan: result.cashWithoutLoan,
      cashGap: result.cashGap,
      breakdown: result.breakdown.map(item => ({
        id: item.id,
        amount: item.amount,
        calculationMode: item.calculationMode,
      })),
    },
    {
      totalRequiredEquity: 1_050_000,
      minRequiredCash: 1_050_000,
      recommendedCash: 1_050_000,
      cashWithoutLoan: 1_050_000,
      cashGap: -1_050_000,
      breakdown: [
        { id: 'down-payment', amount: 0, calculationMode: 'auto' },
        { id: 'contract-stamp-tax', amount: 0, calculationMode: 'auto' },
        { id: 'acquisition-tax', amount: 0, calculationMode: 'auto' },
        { id: 'local-education-tax', amount: 0, calculationMode: 'auto' },
        { id: 'rural-special-tax', amount: 0, calculationMode: 'auto' },
        { id: 'registration-tax', amount: 0, calculationMode: 'auto' },
        { id: 'stamp-tax', amount: 0, calculationMode: 'auto' },
        { id: 'national-housing-bond', amount: 0, calculationMode: 'auto' },
        { id: 'brokerage-fee', amount: 0, calculationMode: 'auto' },
        { id: 'lawyer-fee', amount: 0, calculationMode: 'auto' },
        { id: 'management-deposit', amount: 0, calculationMode: 'manual' },
        { id: 'moving-fee', amount: 1_000_000, calculationMode: 'auto' },
        { id: 'contingency', amount: 50_000, calculationMode: 'auto' },
        { id: 'balance', amount: 0, calculationMode: 'auto' },
      ],
    }
  );
});

test('계약금은 소수 원 단위를 버림한다', () => {
  const result = calculateHomeBuyingFunds(
    createInput({
      salePrice: 123_456_789,
      downPaymentRatio: 10.5,
      brokerageFeePreset: 'manual',
      lawyerFeePreset: 'manual',
      movingFeePreset: 'manual',
      manualAcquisitionTax: 0,
      manualLocalEducationTax: 0,
      manualRuralSpecialTax: 0,
      manualRegistrationTax: 0,
      manualNationalHousingBond: 0,
      manualBrokerageFee: 0,
      manualLawyerFee: 0,
      manualManagementDeposit: 0,
      manualMovingFee: 0,
      contingencyRatio: 0,
    })
  );

  assert.deepEqual(
    result.breakdown.find(item => item.id === 'down-payment'),
    {
      id: 'down-payment',
      stage: 'contract',
      category: 'other',
      label: '계약금',
      amount: 12_962_962,
      calculationMode: 'auto',
      confidence: 'high',
      formula: '매매가 × 10.5%',
    }
  );
});

test('취득세는 지방세법 제11조제1항제8호 기준 구간 경계 결과를 갖는다', () => {
  // 2026-08-03 기준 「지방세법」 제11조제1항제8호(law.go.kr, MST=282559, JO=001100) 검증 결과,
  // 기존 취득세 구간(6천만원 breakpoint, 1.3%/2.8%/4% 임의 기울기)이 법정 세율표와 달라
  // 아래 기대값을 실제 법령 기준(6억 이하 1%, 6~9억 보간식, 9억 초과 3%)으로 갱신했다.
  //
  // 옛 코드에는 6천만원 지점에 별도 breakpoint가 있었지만 새 세율표(가목: 6억 이하 전부 1%
  // 단일 구간)에는 그런 경계가 없으므로 60,000,000/60,000,001 쌍은 더 이상 "경계값 테스트"로서
  // 의미가 없어 제거했다. 6억~9억 보간식(나목)의 내부 값·반올림 tie 케이스는
  // `standard-acquisition-tax-rate.test.mjs`에서 손으로 유도한 값으로 별도 검증한다.
  assert.deepEqual(
    {
      acquisitionTax: [600_000_000, 600_000_001, 900_000_000, 900_000_001].map(
        salePrice => [
          salePrice,
          calculateAcquisitionTax(createInput({ salePrice })),
        ]
      ),
    },
    {
      acquisitionTax: [
        [600_000_000, 6_000_000],
        [600_000_001, 6_000_000],
        [900_000_000, 27_000_000],
        [900_000_001, 27_000_000],
      ],
    }
  );
});

test('국민주택채권은 수도권 여부와 모든 가격 구간 경계를 유지한다', () => {
  const standardPrices = [
    19_999_999, 20_000_000, 49_999_999, 50_000_000, 99_999_999, 100_000_000,
    159_999_999, 160_000_000, 259_999_999, 260_000_000, 599_999_999,
    600_000_000,
  ];

  assert.deepEqual(
    {
      metro: standardPrices.map(standardPrice => [
        standardPrice,
        calculateNationalHousingBond(standardPrice, true),
      ]),
      other: standardPrices.map(standardPrice => [
        standardPrice,
        calculateNationalHousingBond(standardPrice, false),
      ]),
    },
    {
      metro: [
        [19_999_999, 0],
        [20_000_000, 36_400],
        [49_999_999, 90_999],
        [50_000_000, 133_000],
        [99_999_999, 265_999],
        [100_000_000, 294_000],
        [159_999_999, 470_399],
        [160_000_000, 515_200],
        [259_999_999, 837_199],
        [260_000_000, 946_400],
        [599_999_999, 2_183_999],
        [600_000_000, 2_604_000],
      ],
      other: [
        [19_999_999, 0],
        [20_000_000, 36_400],
        [49_999_999, 90_999],
        [50_000_000, 98_000],
        [99_999_999, 195_999],
        [100_000_000, 224_000],
        [159_999_999, 358_399],
        [160_000_000, 403_200],
        [259_999_999, 655_199],
        [260_000_000, 764_400],
        [599_999_999, 1_763_999],
        [600_000_000, 2_184_000],
      ],
    }
  );
});

// T1(주담대 한도 계산기)의 실수령액 `Math.max(0, commitmentAmount - defenseFundAmount)`와
// 1원 오차 없이 일치하도록 대출금이 방공제보다 작으면 실제 받는 대출금을 0원으로 하한 제한한다.
test('방공제가 대출금보다 크면 실제 대출금을 0원으로 제한해 잔금에 반영한다', () => {
  const result = calculateHomeBuyingFunds(
    createInput({
      salePrice: 100_000_000,
      loanAmount: 10_000_000,
      hasDefenseFund: true,
      regionalType: 'seoul',
      brokerageFeePreset: 'manual',
      lawyerFeePreset: 'manual',
      movingFeePreset: 'manual',
      manualAcquisitionTax: 0,
      manualLocalEducationTax: 0,
      manualRuralSpecialTax: 0,
      manualRegistrationTax: 0,
      manualNationalHousingBond: 0,
      manualBrokerageFee: 0,
      manualLawyerFee: 0,
      manualManagementDeposit: 0,
      manualMovingFee: 0,
      contingencyRatio: 0,
    })
  );

  assert.deepEqual(
    result.breakdown.find(item => item.id === 'balance'),
    {
      id: 'balance',
      stage: 'balance',
      category: 'other',
      label: '잔금',
      amount: 90_000_000,
      calculationMode: 'auto',
      confidence: 'high',
      formula: '매매가 - 계약금 - 실제받는대출금 (방공제 차감 후)',
    }
  );
});

test('수동 비용 0원은 금액에는 반영하지만 현재 계산 모드는 auto로 표시한다', () => {
  const result = calculateHomeBuyingFunds(
    createInput({
      salePrice: 500_000_000,
      standardPrice: 350_000_000,
      brokerageFeePreset: 'manual',
      lawyerFeePreset: 'manual',
      cleaningFeePreset: 'manual',
      movingFeePreset: 'manual',
      interiorFeePreset: 'manual',
      manualAcquisitionTax: 0,
      manualLocalEducationTax: 0,
      manualRuralSpecialTax: 0,
      manualRegistrationTax: 0,
      manualNationalHousingBond: 0,
      manualBrokerageFee: 0,
      manualLawyerFee: 0,
      manualManagementDeposit: 0,
      manualCleaningFee: 0,
      manualMovingFee: 0,
      manualInteriorFee: 0,
      contingencyRatio: 0,
    })
  );

  assert.deepEqual(
    result.breakdown
      .filter(item =>
        [
          'acquisition-tax',
          'local-education-tax',
          'rural-special-tax',
          'registration-tax',
          'national-housing-bond',
          'brokerage-fee',
          'lawyer-fee',
          'management-deposit',
        ].includes(item.id)
      )
      .map(item => ({
        id: item.id,
        amount: item.amount,
        calculationMode: item.calculationMode,
      })),
    [
      { id: 'acquisition-tax', amount: 0, calculationMode: 'auto' },
      { id: 'local-education-tax', amount: 0, calculationMode: 'auto' },
      { id: 'rural-special-tax', amount: 0, calculationMode: 'auto' },
      { id: 'registration-tax', amount: 0, calculationMode: 'auto' },
      { id: 'national-housing-bond', amount: 0, calculationMode: 'auto' },
      { id: 'brokerage-fee', amount: 0, calculationMode: 'auto' },
      { id: 'lawyer-fee', amount: 0, calculationMode: 'auto' },
      { id: 'management-deposit', amount: 0, calculationMode: 'manual' },
    ]
  );
});

test('청소·인테리어 프리셋 계산값을 유지하고 인테리어는 매매가와 무관한 정액을 반환한다', () => {
  assert.deepEqual(
    {
      cleaningBasic: calculateCleaningFee('basic'),
      cleaningPremium: calculateCleaningFee('premium'),
      interiorBasicLow: calculateInteriorFee(200_000_000, 'basic'),
      interiorBasicHigh: calculateInteriorFee(2_500_000_000, 'basic'),
      interiorStandard: calculateInteriorFee(500_000_000, 'standard'),
      interiorPremium: calculateInteriorFee(500_000_000, 'premium'),
    },
    {
      cleaningBasic: 350_000,
      cleaningPremium: 550_000,
      interiorBasicLow: 15_000_000,
      interiorBasicHigh: 15_000_000,
      interiorStandard: 40_000_000,
      interiorPremium: 65_000_000,
    }
  );
});

test('5억 원 서울 아파트 계약금 5천만 원 기납부 사례는 필요 현금과 부족액을 계산한다', () => {
  const result = calculateHomeBuyingFunds(
    createInput({
      salePrice: 500_000_000,
      loanAmount: 300_000_000,
      currentCash: 150_000_000,
      downPaymentRatio: 10,
      hasDownPaymentPaid: true,
      isAdjustedArea: true,
      houseCount: 0,
      isOver85m2: false,
      isFirstTime: false,
      standardPrice: 350_000_000,
      regionalType: 'seoul',
      hasDefenseFund: false,
      cleaningFeePreset: 'none',
      movingFeePreset: 'small',
      interiorFeePreset: 'none',
      contingencyRatio: 5,
      includeBrokerageVat: true,
      contractStampTaxShare: 'full',
      nationalHousingBondDiscountRatePercent: 14,
    })
  );

  const amountOf = id => result.breakdown.find(item => item.id === id)?.amount;

  assert.equal(result.minRequiredCash, 211_590_950);
  assert.equal(result.cashGap, -11_590_950);
  assert.equal(amountOf('lawyer-fee'), 840_000);
  assert.equal(amountOf('contingency'), 551_950);
});

test('5억 원 비조정 무주택 블로그 예시(채권·이사비 제외 다섯 유상 항목)의 소계가 계산기와 일치한다', () => {
  const fivePaidItemIds = [
    'acquisition-tax',
    'local-education-tax',
    'brokerage-fee',
    'contract-stamp-tax',
    'lawyer-fee',
  ];
  const sumFivePaidItems = result =>
    fivePaidItemIds.reduce(
      (sum, id) =>
        sum + (result.breakdown.find(item => item.id === id)?.amount ?? 0),
      0
    );

  const defaultResult = calculateHomeBuyingFunds(
    createInput({
      salePrice: 500_000_000,
      loanAmount: 0,
      isAdjustedArea: false,
      houseCount: 0,
      isOver85m2: false,
      isFirstTime: false,
      standardPrice: 350_000_000,
      regionalType: 'other',
      movingFeePreset: 'manual',
      manualMovingFee: 0,
      contingencyRatio: 0,
      includeBrokerageVat: true,
      contractStampTaxShare: 'full',
    })
  );
  const reducedResult = calculateHomeBuyingFunds(
    createInput({
      salePrice: 500_000_000,
      loanAmount: 0,
      isAdjustedArea: false,
      houseCount: 0,
      isOver85m2: false,
      isFirstTime: false,
      standardPrice: 350_000_000,
      regionalType: 'other',
      movingFeePreset: 'manual',
      manualMovingFee: 0,
      contingencyRatio: 0,
      includeBrokerageVat: false,
      contractStampTaxShare: 'half',
    })
  );

  assert.equal(sumFivePaidItems(defaultResult), 8_690_000);
  assert.equal(sumFivePaidItems(reducedResult), 8_415_000);
});
