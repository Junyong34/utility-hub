import assert from 'node:assert/strict';
import test from 'node:test';

import {
  calculateAcquisitionTax,
  calculateBrokerageFee,
  calculateContractStampTax,
  calculateDefenseFundAmount,
  calculateHomeBuyingFunds,
  calculateNationalHousingBond,
  calculateStampTax,
} from '../public.ts';

// 2026-12-11 기준 법령·공식 자료로 다시 확인한 세율·요율의 경계값을 고정한다.
// 각 테스트 위 주석에 출처를 남긴다.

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
    contingencyRatio: 0,
    ...overrides,
  };
}

function amountsOf(result, ids) {
  return Object.fromEntries(
    ids.map(id => [id, result.breakdown.find(item => item.id === id)?.amount])
  );
}

// 서울특별시 주택중개보수 등에 관한 조례 별표1(2021-12-30 시행), 서울부동산정보광장 공시:
// 5천만 미만 0.6%(한도 25만) / 5천만~2억 미만 0.5%(한도 80만) / 2억~9억 미만 0.4% /
// 9억~12억 미만 0.5% / 12억~15억 미만 0.6% / 15억 이상 0.7%
test('중개보수는 2021년 개편 요율과 한도를 구간 경계(미만)까지 따른다', () => {
  const prices = [
    40_000_000, 49_999_999, 50_000_000, 150_000_000, 199_999_999, 200_000_000,
    700_000_000, 899_999_999, 900_000_000, 1_199_999_999, 1_200_000_000,
    1_499_999_999, 1_500_000_000, 2_000_000_000,
  ];

  assert.deepEqual(
    prices.map(price => [
      price,
      calculateBrokerageFee({ dealType: 'sale', amount: price }).fee,
    ]),
    [
      [40_000_000, 240_000],
      [49_999_999, 250_000],
      [50_000_000, 250_000],
      [150_000_000, 750_000],
      [199_999_999, 800_000],
      [200_000_000, 800_000],
      [700_000_000, 2_800_000],
      [899_999_999, 3_599_999],
      [900_000_000, 4_500_000],
      [1_199_999_999, 5_999_999],
      [1_200_000_000, 7_200_000],
      [1_499_999_999, 8_999_999],
      [1_500_000_000, 10_500_000],
      [2_000_000_000, 14_000_000],
    ]
  );
});

// 「지방세법」 제23조제1호: 취득을 원인으로 하는 등기는 등록면허세 대상이 아니다(취득세에 통합).
test('매매로 인한 소유권이전 등기에는 등록면허세가 붙지 않는다', () => {
  const result = calculateHomeBuyingFunds(
    createInput({ salePrice: 700_000_000, standardPrice: 490_000_000 })
  );

  assert.equal(amountsOf(result, ['registration-tax'])['registration-tax'], 0);
});

// 「인지세법」 제3조제1항제1호·제2호, 제6조제8호(금전소비대차 5천만원 이하 비과세),
// 하나은행 대출 상품설명서(2025-12-01): 5천만 초과~1억 7만 / 1억 초과~10억 15만 /
// 10억 초과 35만, 은행과 고객이 50%씩 부담.
test('대출 약정 인지세는 5천만원 이하 비과세이고 매수인은 절반만 낸다', () => {
  const loans = [
    0, 50_000_000, 50_000_001, 100_000_000, 100_000_001, 1_000_000_000,
    1_000_000_001,
  ];

  assert.deepEqual(
    loans.map(loan => [loan, calculateStampTax(loan)]),
    [
      [0, 0],
      [50_000_000, 0],
      [50_000_001, 35_000],
      [100_000_000, 35_000],
      [100_000_001, 75_000],
      [1_000_000_000, 75_000],
      [1_000_000_001, 175_000],
    ]
  );
});

// 「인지세법」 제3조제1항제1호, 제6조제5호(주택 소유권 이전 증서 1억원 이하 비과세).
// 기본값('full')은 등기 실무상 매수인이 전액 부담하는 관행이며, 'half'는 매도인과 절반 분담 협의 시 적용한다.
test('매매계약서 인지세는 1억원 이하 주택은 비과세이고 전액/절반 옵션을 지원한다', () => {
  const prices = [100_000_000, 100_000_001, 1_000_000_000, 1_000_000_001];

  assert.deepEqual(
    prices.map(price => [price, calculateContractStampTax(price)]),
    [
      [100_000_000, 0],
      [100_000_001, 150_000],
      [1_000_000_000, 150_000],
      [1_000_000_001, 350_000],
    ]
  );
  assert.deepEqual(
    prices.map(price => [price, calculateContractStampTax(price, 'half')]),
    [
      [100_000_000, 0],
      [100_000_001, 75_000],
      [1_000_000_000, 75_000],
      [1_000_000_001, 175_000],
    ]
  );
});

test('매매계약서 인지세는 계약 단계 필요자금에 포함된다', () => {
  const result = calculateHomeBuyingFunds(
    createInput({ salePrice: 500_000_000 })
  );

  assert.deepEqual(
    result.breakdown.find(item => item.id === 'contract-stamp-tax'),
    {
      id: 'contract-stamp-tax',
      stage: 'contract',
      category: 'public',
      label: '인지세(매매계약서)',
      amount: 150_000,
      calculationMode: 'auto',
      confidence: 'medium',
      note: '실무 등기 관행(매수인 전액) 기준 · 매도인과 50% 분담 협의 가능',
    }
  );
});

test('중개보수 자동 계산은 기본 부가세 10%를 포함하고 미포함 옵션을 지원한다', () => {
  const withVat = calculateHomeBuyingFunds(
    createInput({ salePrice: 500_000_000 })
  );
  const withoutVat = calculateHomeBuyingFunds(
    createInput({ salePrice: 500_000_000, includeBrokerageVat: false })
  );

  assert.equal(
    amountsOf(withVat, ['brokerage-fee'])['brokerage-fee'],
    2_200_000
  );
  assert.equal(
    amountsOf(withoutVat, ['brokerage-fee'])['brokerage-fee'],
    2_000_000
  );
});

// 여수시 2026 지방세 안내(주택 유상승계취득 세율표): 취득 후 2주택 조정 8%·비조정 1~3%,
// 3주택 조정 12%·비조정 8%, 4주택 이상 12%, 일시적 2주택은 1주택 세율.
// 주택 수 입력은 화면 안내대로 '현재 보유 주택 수'(이번 취득 전)로 해석한다.
test('취득세는 현재 보유 주택 수에 이번 취득을 더한 주택 수로 세율을 정한다', () => {
  const salePrice = 1_000_000_000;
  const cases = [
    { houseCount: 1, isAdjustedArea: false },
    { houseCount: 1, isAdjustedArea: true },
    { houseCount: 1, isAdjustedArea: true, isTempTwoHouse: true },
    { houseCount: 2, isAdjustedArea: false },
    { houseCount: 2, isAdjustedArea: true },
    { houseCount: 3, isAdjustedArea: false },
  ];

  assert.deepEqual(
    cases.map(overrides =>
      calculateAcquisitionTax(createInput({ salePrice, ...overrides }))
    ),
    [30_000_000, 80_000_000, 30_000_000, 80_000_000, 120_000_000, 120_000_000]
  );
});

test('일시적 2주택은 6억~9억 구간에서도 1주택 표준세율을 쓴다', () => {
  const tempTwoHouse = calculateAcquisitionTax(
    createInput({
      salePrice: 800_000_000,
      houseCount: 1,
      isAdjustedArea: true,
      isTempTwoHouse: true,
    })
  );

  assert.equal(tempTwoHouse, 18_640_000);
});

// 「지방세법」 제151조제1항제1호나목: 제13조의2 중과 시 지방교육세는
// (제11조제1항제7호나목 4% − 중과기준세율 2%) × 20% = 과세표준의 0.4%.
// 농어촌특별세: 「농어촌특별세법」 제4조제11호·시행령 제4조(국민주택규모 85㎡ 이하 비과세),
// 제5조제1항제6호(표준세율 2% 의제 취득세액의 10% = 0.2%), 중과 8%는 0.6%·12%는 1.0%.
test('중과 주택은 지방교육세 0.4%, 85㎡ 초과 시 농어촌특별세 0.6%·1.0%를 낸다', () => {
  const ids = ['acquisition-tax', 'local-education-tax', 'rural-special-tax'];
  const eightPercent = calculateHomeBuyingFunds(
    createInput({
      salePrice: 1_000_000_000,
      houseCount: 1,
      isAdjustedArea: true,
      isOver85m2: true,
    })
  );
  const twelvePercent = calculateHomeBuyingFunds(
    createInput({
      salePrice: 1_000_000_000,
      houseCount: 2,
      isAdjustedArea: true,
      isOver85m2: true,
    })
  );

  assert.deepEqual(
    [amountsOf(eightPercent, ids), amountsOf(twelvePercent, ids)],
    [
      {
        'acquisition-tax': 80_000_000,
        'local-education-tax': 4_000_000,
        'rural-special-tax': 6_000_000,
      },
      {
        'acquisition-tax': 120_000_000,
        'local-education-tax': 4_000_000,
        'rural-special-tax': 10_000_000,
      },
    ]
  );
});

test('전용 85㎡ 이하 주택은 가격·주택 수와 무관하게 농어촌특별세가 없다', () => {
  const cases = [
    { salePrice: 700_000_000 },
    { salePrice: 1_000_000_000, houseCount: 2, isAdjustedArea: true },
  ];

  assert.deepEqual(
    cases.map(
      overrides =>
        amountsOf(calculateHomeBuyingFunds(createInput(overrides)), [
          'rural-special-tax',
        ])['rural-special-tax']
    ),
    [0, 0]
  );
});

test('전용 85㎡ 초과 일반세율 주택의 농어촌특별세는 취득가액의 0.2%다', () => {
  const result = calculateHomeBuyingFunds(
    createInput({ salePrice: 700_000_000, isOver85m2: true })
  );

  assert.equal(
    amountsOf(result, ['rural-special-tax'])['rural-special-tax'],
    1_400_000
  );
});

// KB Think 국민주택채권 매입률 표: '특별·광역시'와 '그 외 지역'으로만 나뉜다.
// 서울 밖 과밀억제권역(경기 성남·고양 등)은 '그 외 지역' 요율을 쓴다.
test('과밀억제권역은 국민주택채권을 그 외 지역 요율로 계산한다', () => {
  const result = calculateHomeBuyingFunds(
    createInput({
      salePrice: 500_000_000,
      standardPrice: 350_000_000,
      regionalType: 'overconcentration',
    })
  );

  assert.equal(
    amountsOf(result, ['national-housing-bond'])['national-housing-bond'],
    calculateNationalHousingBond(350_000_000, false)
  );
});

// 「주택임대차보호법 시행령」 제10조제1항(2023-02-21 개정).
test('방공제 금액은 2023년 개정 최우선변제금을 따른다', () => {
  assert.deepEqual(
    ['seoul', 'overconcentration', 'metro', 'other'].map(regionalType => [
      regionalType,
      calculateDefenseFundAmount(regionalType),
    ]),
    [
      ['seoul', 55_000_000],
      ['overconcentration', 48_000_000],
      ['metro', 28_000_000],
      ['other', 25_000_000],
    ]
  );
});

// 「지방세법」 제151조제1항제1호나목은 중과 요건(제13조의2)에 따라 정해지므로,
// 취득세를 직접 입력해도 중과 주택이면 지방교육세는 0.4%다.
test('중과 주택은 취득세를 직접 입력해도 지방교육세가 0.4%로 같다', () => {
  const heavy = {
    salePrice: 500_000_000,
    houseCount: 1,
    isAdjustedArea: true,
  };
  const auto = calculateHomeBuyingFunds(createInput(heavy));
  const manual = calculateHomeBuyingFunds(
    createInput({ ...heavy, manualAcquisitionTax: 40_000_000 })
  );

  assert.deepEqual(
    [
      amountsOf(auto, ['local-education-tax']),
      amountsOf(manual, ['local-education-tax']),
    ],
    [{ 'local-education-tax': 2_000_000 }, { 'local-education-tax': 2_000_000 }]
  );
});

// 「지방세법 시행령」 제28조의2: 공시가격 1억원 이하(비수도권 2억원 이하, 2025-01-02 이후 취득분)
// 정비구역 밖 주택 등은 중과 제외 → 표준세율. 정책브리핑 2025-04-22.
test('중과 제외 주택은 다주택이어도 표준세율로 계산한다', () => {
  const ids = ['acquisition-tax', 'local-education-tax'];
  const result = calculateHomeBuyingFunds(
    createInput({
      salePrice: 200_000_000,
      standardPrice: 150_000_000,
      houseCount: 2,
      isAdjustedArea: false,
      isHeavyTaxExcluded: true,
    })
  );

  assert.deepEqual(amountsOf(result, ids), {
    'acquisition-tax': 2_000_000,
    'local-education-tax': 200_000,
  });
});

test('일시적 2주택 선택은 1주택 보유자일 때만 계산에 반영된다', () => {
  const twoHousesOwned = calculateAcquisitionTax(
    createInput({
      salePrice: 800_000_000,
      houseCount: 2,
      isAdjustedArea: true,
      isTempTwoHouse: true,
    })
  );

  assert.equal(twoHousesOwned, 96_000_000);
});
