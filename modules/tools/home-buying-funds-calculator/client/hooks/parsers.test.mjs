import assert from 'node:assert/strict';
import test from 'node:test';

import * as parsers from './parsers.ts';

const QUERY_PARSERS = {
  salePrice: parsers.salePriceParser,
  loanAmount: parsers.loanAmountParser,
  currentCash: parsers.currentCashParser,
  downPaymentRatio: parsers.downPaymentRatioParser,
  hasDefenseFund: parsers.hasDefenseFundParser,
  hasDownPaymentPaid: parsers.hasDownPaymentPaidParser,
  isAdjustedArea: parsers.isAdjustedAreaParser,
  houseCount: parsers.houseCountParser,
  ownedHouseCount: parsers.ownedHouseCountParser,
  isHeavyTaxExcluded: parsers.isHeavyTaxExcludedParser,
  isOver85m2: parsers.isOver85m2Parser,
  isFirstTime: parsers.isFirstTimeParser,
  isTempTwoHouse: parsers.isTempTwoHouseParser,
  standardPrice: parsers.standardPriceParser,
  regionalType: parsers.regionalTypeParser,
  brokerageFeePreset: parsers.brokerageFeePresetParser,
  includeBrokerageVat: parsers.includeBrokerageVatParser,
  lawyerFeePreset: parsers.lawyerFeePresetParser,
  contractStampTaxShare: parsers.contractStampTaxShareParser,
  bondDiscountRate: parsers.bondDiscountRateParser,
  cleaningFeePreset: parsers.cleaningFeePresetParser,
  movingFeePreset: parsers.movingFeePresetParser,
  interiorFeePreset: parsers.interiorFeePresetParser,
  manualAcquisitionTax: parsers.manualAcquisitionTaxParser,
  manualLocalEducationTax: parsers.manualLocalEducationTaxParser,
  manualRuralSpecialTax: parsers.manualRuralSpecialTaxParser,
  manualRegistrationTax: parsers.manualRegistrationTaxParser,
  manualNationalHousingBond: parsers.manualNationalHousingBondParser,
  manualBrokerageFee: parsers.manualBrokerageFeeParser,
  manualLawyerFee: parsers.manualLawyerFeeParser,
  manualManagementDeposit: parsers.manualManagementDepositParser,
  manualCleaningFee: parsers.manualCleaningFeeParser,
  manualMovingFee: parsers.manualMovingFeeParser,
  manualInteriorFee: parsers.manualInteriorFeeParser,
  manualDefenseFundAmount: parsers.manualDefenseFundAmountParser,
  contingencyRatio: parsers.contingencyRatioParser,
};

function decodeAbsentQuery() {
  return Object.fromEntries(
    Object.entries(QUERY_PARSERS).map(([queryKey, parser]) => [
      queryKey,
      parser.parseServerSide(null),
    ])
  );
}

test('query가 없으면 36개 입력을 현재 초기화 상태로 복구한다', () => {
  assert.deepEqual(decodeAbsentQuery(), {
    salePrice: 0,
    loanAmount: 0,
    currentCash: 0,
    downPaymentRatio: 10,
    hasDefenseFund: false,
    hasDownPaymentPaid: false,
    isAdjustedArea: false,
    houseCount: 0,
    ownedHouseCount: null,
    isHeavyTaxExcluded: false,
    isOver85m2: false,
    isFirstTime: false,
    isTempTwoHouse: false,
    standardPrice: 0,
    regionalType: 'seoul',
    brokerageFeePreset: 'auto',
    includeBrokerageVat: true,
    lawyerFeePreset: 'auto',
    contractStampTaxShare: 'full',
    bondDiscountRate: 14,
    cleaningFeePreset: 'none',
    movingFeePreset: 'small',
    interiorFeePreset: 'none',
    manualAcquisitionTax: null,
    manualLocalEducationTax: null,
    manualRuralSpecialTax: null,
    manualRegistrationTax: null,
    manualNationalHousingBond: null,
    manualBrokerageFee: null,
    manualLawyerFee: null,
    manualManagementDeposit: null,
    manualCleaningFee: null,
    manualMovingFee: null,
    manualInteriorFee: null,
    manualDefenseFundAmount: null,
    contingencyRatio: 5,
  });
});

test('36개 공개 query key는 수동 0원 값을 포함해 URL 문자열로 왕복한다', () => {
  const state = {
    salePrice: 500_000_000,
    loanAmount: 350_000_000,
    currentCash: 150_000_000,
    downPaymentRatio: 10.5,
    hasDefenseFund: true,
    hasDownPaymentPaid: true,
    isAdjustedArea: true,
    houseCount: 2,
    ownedHouseCount: 1,
    isHeavyTaxExcluded: true,
    isOver85m2: true,
    isFirstTime: true,
    isTempTwoHouse: true,
    standardPrice: 350_000_000,
    regionalType: 'overconcentration',
    brokerageFeePreset: 'manual',
    includeBrokerageVat: false,
    lawyerFeePreset: 'manual',
    contractStampTaxShare: 'half',
    bondDiscountRate: 12.5,
    cleaningFeePreset: 'premium',
    movingFeePreset: 'large',
    interiorFeePreset: 'standard',
    manualAcquisitionTax: 0,
    manualLocalEducationTax: 10_000,
    manualRuralSpecialTax: 20_000,
    manualRegistrationTax: 30_000,
    manualNationalHousingBond: 40_000,
    manualBrokerageFee: 50_000,
    manualLawyerFee: 60_000,
    manualManagementDeposit: 70_000,
    manualCleaningFee: 80_000,
    manualMovingFee: 90_000,
    manualInteriorFee: 100_000,
    manualDefenseFundAmount: 0,
    contingencyRatio: 7.5,
  };
  const serializedEntries = Object.entries(QUERY_PARSERS).map(
    ([queryKey, parser]) => [queryKey, parser.serialize(state[queryKey])]
  );
  const serialized = new URLSearchParams(serializedEntries).toString();
  const hydrated = Object.fromEntries(
    serializedEntries.map(([queryKey, value]) => [
      queryKey,
      QUERY_PARSERS[queryKey].parse(value),
    ])
  );

  assert.deepEqual(
    {
      serialized,
      hydrated,
    },
    {
      serialized:
        'salePrice=500000000&loanAmount=350000000&currentCash=150000000&downPaymentRatio=10.5&hasDefenseFund=true&hasDownPaymentPaid=true&isAdjustedArea=true&houseCount=2&ownedHouseCount=1&isHeavyTaxExcluded=true&isOver85m2=true&isFirstTime=true&isTempTwoHouse=true&standardPrice=350000000&regionalType=overconcentration&brokerageFeePreset=manual&includeBrokerageVat=false&lawyerFeePreset=manual&contractStampTaxShare=half&bondDiscountRate=12.5&cleaningFeePreset=premium&movingFeePreset=large&interiorFeePreset=standard&manualAcquisitionTax=0&manualLocalEducationTax=10000&manualRuralSpecialTax=20000&manualRegistrationTax=30000&manualNationalHousingBond=40000&manualBrokerageFee=50000&manualLawyerFee=60000&manualManagementDeposit=70000&manualCleaningFee=80000&manualMovingFee=90000&manualInteriorFee=100000&manualDefenseFundAmount=0&contingencyRatio=7.5',
      hydrated: state,
    }
  );
});

test('잘못된 enum과 숫자는 현재 parser별 기본값 또는 null로 복구한다', () => {
  assert.deepEqual(
    {
      regionalType: parsers.regionalTypeParser.parseServerSide('invalid'),
      brokerageFeePreset:
        parsers.brokerageFeePresetParser.parseServerSide('invalid'),
      lawyerFeePreset: parsers.lawyerFeePresetParser.parseServerSide('invalid'),
      contractStampTaxShare:
        parsers.contractStampTaxShareParser.parseServerSide('invalid'),
      bondDiscountRate:
        parsers.bondDiscountRateParser.parseServerSide('invalid'),
      cleaningFeePreset:
        parsers.cleaningFeePresetParser.parseServerSide('invalid'),
      movingFeePreset: parsers.movingFeePresetParser.parseServerSide('invalid'),
      interiorFeePreset:
        parsers.interiorFeePresetParser.parseServerSide('invalid'),
      salePrice: parsers.salePriceParser.parseServerSide('invalid'),
      contingencyRatio:
        parsers.contingencyRatioParser.parseServerSide('invalid'),
      manualAcquisitionTax:
        parsers.manualAcquisitionTaxParser.parseServerSide('invalid'),
    },
    {
      regionalType: 'seoul',
      brokerageFeePreset: 'auto',
      lawyerFeePreset: 'auto',
      contractStampTaxShare: 'full',
      bondDiscountRate: 14,
      cleaningFeePreset: 'none',
      movingFeePreset: 'small',
      interiorFeePreset: 'none',
      salePrice: 0,
      contingencyRatio: 5,
      manualAcquisitionTax: null,
    }
  );
});

test('보유 주택 수는 새 query를 우선하고 예전 houseCount 링크는 결과가 유지되도록 1을 뺀다', () => {
  const cases = [
    { ownedHouseCount: 1, houseCount: 3 },
    { ownedHouseCount: null, houseCount: 0 },
    { ownedHouseCount: null, houseCount: 1 },
    { ownedHouseCount: null, houseCount: 2 },
    { ownedHouseCount: null, houseCount: 3 },
  ];

  assert.deepEqual(cases.map(parsers.resolveOwnedHouseCount), [1, 0, 0, 1, 2]);
});

test('기납부 금액 파서는 계약금·옵션·중도금 차수 배열을 URL 문자열로 왕복한다', () => {
  assert.deepEqual(
    {
      paidDownPayment: parsers.paidDownPaymentParser.parseServerSide(null),
      paidOptionAmount: parsers.paidOptionAmountParser.parseServerSide(null),
      paidInterimPayments:
        parsers.paidInterimPaymentsParser.parseServerSide(null),
    },
    {
      paidDownPayment: 0,
      paidOptionAmount: 0,
      paidInterimPayments: [],
    }
  );

  const serializedInterim = parsers.paidInterimPaymentsParser.serialize([
    50_000_000, 0, 30_000_000,
  ]);
  assert.equal(serializedInterim, '50000000,0,30000000');
  assert.deepEqual(
    parsers.paidInterimPaymentsParser.parse(serializedInterim),
    [50_000_000, 0, 30_000_000]
  );
  assert.deepEqual(
    parsers.paidInterimPaymentsParser.parse('50000000,invalid,-100'),
    [50_000_000, 0, 0]
  );
});

test('매매·분양 유형과 분양 세부 가격 파서는 기본값과 왕복 직렬화를 유지한다', () => {
  assert.deepEqual(
    {
      purchaseType: parsers.purchaseTypeParser.parseServerSide(null),
      invalidType: parsers.purchaseTypeParser.parseServerSide('unknown'),
      balconyExtensionFee:
        parsers.balconyExtensionFeeParser.parseServerSide(null),
      optionFee: parsers.optionFeeParser.parseServerSide(null),
    },
    {
      purchaseType: 'resale',
      invalidType: 'resale',
      balconyExtensionFee: 0,
      optionFee: 0,
    }
  );

  assert.equal(parsers.purchaseTypeParser.parse('presale'), 'presale');
  assert.equal(parsers.purchaseTypeParser.serialize('presale'), 'presale');
  assert.equal(parsers.balconyExtensionFeeParser.parse('15000000'), 15_000_000);
  assert.equal(parsers.optionFeeParser.parse('12000000'), 12_000_000);
});

test('취득세 감면 유형과 직접 입력 감면액 파서는 기본값과 왕복 직렬화를 유지한다', () => {
  assert.equal(
    parsers.acquisitionTaxReliefTypeParser.parseServerSide(null),
    null
  );
  assert.equal(
    parsers.acquisitionTaxReliefTypeParser.parseServerSide('invalid'),
    null
  );
  assert.equal(
    parsers.acquisitionTaxReliefTypeParser.parse('newborn'),
    'newborn'
  );
  assert.equal(
    parsers.acquisitionTaxReliefTypeParser.parse('manual'),
    'manual'
  );
  assert.equal(
    parsers.manualAcquisitionTaxReliefParser.parseServerSide(null),
    0
  );
  assert.equal(
    parsers.manualAcquisitionTaxReliefParser.parse('3000000'),
    3_000_000
  );
});

test('소재지 코드와 잔금일·등기 예정일 파서는 유효값만 통과시키고 기본값은 null을 유지한다', () => {
  assert.equal(parsers.regionCodeParser.parseServerSide(null), null);
  assert.equal(parsers.regionCodeParser.parseServerSide('invalid'), null);
  assert.equal(parsers.regionCodeParser.parseServerSide('11'), null); // 시·도 코드는 불가
  assert.equal(parsers.regionCodeParser.parse('11680'), '11680');
  assert.equal(parsers.regionCodeParser.serialize('41135'), '41135');

  assert.equal(parsers.acquisitionDateParser.parseServerSide(null), null);
  assert.equal(
    parsers.acquisitionDateParser.parseServerSide('2026-02-30'),
    null
  );
  assert.equal(parsers.acquisitionDateParser.parse('2026-12-20'), '2026-12-20');
  assert.equal(
    parsers.registrationDateParser.parseServerSide('2026/12/24'),
    null
  );
  assert.equal(
    parsers.registrationDateParser.parse('2026-12-24'),
    '2026-12-24'
  );
});

test('개인 금액 키와 비민감 URL 파서가 겹치지 않고 전체 47개 필드를 나눈다', () => {
  const sensitiveKeys = [...parsers.SENSITIVE_FUNDS_QUERY_KEYS];
  const nonSensitiveKeys = Object.keys(
    parsers.NON_SENSITIVE_FUNDS_QUERY_PARSERS
  );
  const overlap = sensitiveKeys.filter(key => nonSensitiveKeys.includes(key));

  assert.deepEqual(overlap, []);
  assert.equal(sensitiveKeys.length, 22);
  assert.equal(nonSensitiveKeys.length, 25);
  assert.equal(Object.keys(parsers.ALL_FUNDS_QUERY_PARSERS).length, 47);
});

test('parseSensitiveFundsFromSearchParams는 URL의 개인 금액 파라미터만 파싱하고 존재 여부를 알린다', () => {
  const empty = parsers.parseSensitiveFundsFromSearchParams(
    new URLSearchParams('regionCode=11680&purchaseType=presale')
  );
  assert.deepEqual(empty, { patch: {}, hasSensitiveParams: false });

  const hydrated = parsers.parseSensitiveFundsFromSearchParams(
    new URLSearchParams(
      'regionCode=11680&salePrice=500000000&manualAcquisitionTax=0&paidInterimPayments=50000000,0,30000000&loanAmount=invalid'
    )
  );
  assert.deepEqual(hydrated, {
    hasSensitiveParams: true,
    patch: {
      salePrice: 500_000_000,
      loanAmount: 0,
      paidInterimPayments: [50_000_000, 0, 30_000_000],
      manualAcquisitionTax: 0,
    },
  });
});

test('buildHomeBuyingShareUrl은 기본값을 생략하고 share=1과 수동 0원을 포함한 전체 공유 URL을 만든다', () => {
  assert.equal(
    parsers.buildHomeBuyingShareUrl(
      {
        ...parsers.DEFAULT_PERSONAL_AMOUNTS_STATE,
        purchaseType: 'resale',
        downPaymentRatio: 10,
        contingencyRatio: 5,
      },
      'https://www.zento.kr/tools/home-buying-funds-calculator'
    ),
    'https://www.zento.kr/tools/home-buying-funds-calculator?share=1'
  );

  const shareUrl = parsers.buildHomeBuyingShareUrl(
    {
      ...parsers.DEFAULT_PERSONAL_AMOUNTS_STATE,
      purchaseType: 'presale',
      salePrice: 500_000_000,
      balconyExtensionFee: 15_000_000,
      optionFee: 10_000_000,
      regionCode: '28185',
      manualAcquisitionTax: 0,
      paidInterimPayments: [50_000_000, 30_000_000],
    },
    'https://www.zento.kr/tools/home-buying-funds-calculator'
  );
  const parsed = new URL(shareUrl);

  assert.equal(parsed.origin, 'https://www.zento.kr');
  assert.equal(parsed.pathname, '/tools/home-buying-funds-calculator');
  assert.equal(parsed.searchParams.get('share'), '1');
  assert.equal(parsed.searchParams.get('purchaseType'), 'presale');
  assert.equal(parsed.searchParams.get('salePrice'), '500000000');
  assert.equal(parsed.searchParams.get('balconyExtensionFee'), '15000000');
  assert.equal(parsed.searchParams.get('optionFee'), '10000000');
  assert.equal(parsed.searchParams.get('regionCode'), '28185');
  assert.equal(parsed.searchParams.get('manualAcquisitionTax'), '0');
  assert.equal(
    parsed.searchParams.get('paidInterimPayments'),
    '50000000,30000000'
  );
  assert.equal(parsed.searchParams.has('loanAmount'), false);
  assert.equal(parsed.searchParams.has('downPaymentRatio'), false);

  const restoredSensitive = parsers.parseSensitiveFundsFromSearchParams(
    parsed.searchParams
  );
  assert.deepEqual(restoredSensitive, {
    hasSensitiveParams: true,
    patch: {
      salePrice: 500_000_000,
      balconyExtensionFee: 15_000_000,
      optionFee: 10_000_000,
      paidInterimPayments: [50_000_000, 30_000_000],
      manualAcquisitionTax: 0,
    },
  });
});

test('parsePersonalAmountsDraft는 유효한 v1 draft를 복구하고 손상되거나 버전이 다른 값은 거부한다', () => {
  assert.equal(parsers.parsePersonalAmountsDraft('{broken'), null);
  assert.equal(parsers.parsePersonalAmountsDraft('[]'), null);
  assert.equal(
    parsers.parsePersonalAmountsDraft(
      JSON.stringify({ version: 2, value: { salePrice: 100 } })
    ),
    null
  );

  const parsed = parsers.parsePersonalAmountsDraft(
    JSON.stringify({
      version: 1,
      value: {
        salePrice: 500_000_000,
        loanAmount: -100,
        manualAcquisitionTax: 0,
        manualBrokerageFee: null,
        paidInterimPayments: [50_000_000, -1, 30_000_000],
      },
    })
  );

  assert.deepEqual(parsed, {
    ...parsers.DEFAULT_PERSONAL_AMOUNTS_STATE,
    salePrice: 500_000_000,
    loanAmount: 0,
    manualAcquisitionTax: 0,
    manualBrokerageFee: null,
    paidInterimPayments: [50_000_000, 0, 30_000_000],
  });
});

test('허가 전 완납 날짜를 세션 초안에서 복원하며 잘못된 날짜는 버린다', () => {
  const draft = parsers.parsePersonalAmountsDraft(
    JSON.stringify({
      version: 1,
      value: {
        paidBeforeLandPermit: true,
        permitDates: {
          acquisitionDate: '2027-01-31',
          registrationDate: '2027-02-30',
        },
      },
    })
  );
  assert.deepEqual(draft?.permitDates, {
    acquisitionDate: '2027-01-31',
    registrationDate: null,
  });
});
