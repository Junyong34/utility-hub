import assert from 'node:assert/strict';
import test from 'node:test';

import {
  DEFAULT_NATIONAL_HOUSING_BOND_DISCOUNT_RATE,
  HOME_BUYING_FUNDS_CALCULATOR_MANIFEST,
  calculateHomeBuyingFunds,
  calculateNationalHousingBond,
  calculateNationalHousingBondBreakdown,
  isNationalHousingBondMetro,
} from '../public.ts';

function createInput(overrides = {}) {
  return {
    salePrice: 500_000_000,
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
    standardPrice: 350_000_000,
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

test('isNationalHousingBondMetro는 방공제 구역과 무관하게 특별시·광역시 및 전남광주 자치구만 true를 반환한다', () => {
  assert.deepEqual(
    {
      seoul: isNationalHousingBondMetro('11680'), // 서울 강남구
      busan: isNationalHousingBondMetro('26350'), // 부산 해운대구
      daegu: isNationalHousingBondMetro('27260'), // 대구 수성구
      incheonOverconcentration: isNationalHousingBondMetro('28185'), // 인천 연수구 (방공제 overconcentration)
      daejeon: isNationalHousingBondMetro('30200'), // 대전 유성구
      ulsan: isNationalHousingBondMetro('31140'), // 울산 남구
      gwangjuDistrict: isNationalHousingBondMetro('12240'), // 전남광주통합특별시 서구 (자치구)
      jeonnamCity: isNationalHousingBondMetro('12130'), // 전남광주통합특별시 여수시 (시)
      gyeonggiDefenseMetro: isNationalHousingBondMetro('41220'), // 평택시 (방공제 metro지만 경기도)
      gyeonggiPaju: isNationalHousingBondMetro('41480'), // 파주시 (방공제 metro지만 경기도)
      sejong: isNationalHousingBondMetro('36110'), // 세종특별자치시
    },
    {
      seoul: true,
      busan: true,
      daegu: true,
      incheonOverconcentration: true,
      daejeon: true,
      ulsan: true,
      gwangjuDistrict: true,
      jeonnamCity: false,
      gyeonggiDefenseMetro: false,
      gyeonggiPaju: false,
      sejong: false,
    }
  );
});

test('regionCode가 주어지면 인천은 채권 광역시 요율·방공제 과밀억제, 평택은 채권 기타지역 요율·방공제 광역시를 적용한다', () => {
  const incheon = calculateHomeBuyingFunds(
    createInput({
      regionCode: '28185', // 인천 연수구
      loanAmount: 100_000_000,
      hasDefenseFund: true,
      houseCount: 1,
      isAdjustedArea: true, // regionCode(비조정)가 우선해야 함
      regionalType: 'seoul', // regionCode(overconcentration)가 우선해야 함
    })
  );
  const pyeongtaek = calculateHomeBuyingFunds(
    createInput({
      regionCode: '41220', // 경기 평택시
      loanAmount: 100_000_000,
      hasDefenseFund: true,
      houseCount: 1,
      isAdjustedArea: true, // regionCode(비조정)가 우선해야 함
      regionalType: 'seoul', // regionCode(metro)가 우선해야 함
    })
  );

  // 인천 연수구: 비조정 2주택(1%), 채권 특별시·광역시(2.6% -> 9,100,000 * 0.12 = 1,092,000), 방공제 4,800만 -> 잔금 4.5억 - 5,200만 = 398,000,000
  assert.equal(
    incheon.breakdown.find(i => i.id === 'acquisition-tax')?.amount,
    5_000_000
  );
  assert.equal(
    incheon.breakdown.find(i => i.id === 'national-housing-bond')?.amount,
    calculateNationalHousingBond(350_000_000, true)
  );
  assert.equal(
    incheon.breakdown.find(i => i.id === 'balance')?.amount,
    398_000_000
  );

  // 경기 평택시: 비조정 2주택(1%), 채권 그 외 지역(2.1% -> 7,350,000 * 0.12 = 882,000), 방공제 2,800만 -> 잔금 4.5억 - 7,200만 = 378,000,000
  assert.equal(
    pyeongtaek.breakdown.find(i => i.id === 'acquisition-tax')?.amount,
    5_000_000
  );
  assert.equal(
    pyeongtaek.breakdown.find(i => i.id === 'national-housing-bond')?.amount,
    calculateNationalHousingBond(350_000_000, false)
  );
  assert.equal(
    pyeongtaek.breakdown.find(i => i.id === 'balance')?.amount,
    378_000_000
  );
});

test('regionCode가 주어지면 조정대상지역 2주택 중과세율이 region.isTaxAdjusted를 따른다', () => {
  const bundang = calculateHomeBuyingFunds(
    createInput({
      regionCode: '41135', // 성남시 분당구 (조정대상지역)
      houseCount: 1,
      isAdjustedArea: false, // regionCode(조정)가 우선해야 함
    })
  );

  assert.equal(
    bundang.breakdown.find(i => i.id === 'acquisition-tax')?.amount,
    40_000_000
  );
});

test('regionCode가 없으면 기존 regionalType·isAdjustedArea fallback 동작을 그대로 유지한다', () => {
  const legacy = calculateHomeBuyingFunds(
    createInput({
      regionalType: 'metro',
      isAdjustedArea: true,
      houseCount: 1,
    })
  );

  assert.equal(
    legacy.breakdown.find(i => i.id === 'acquisition-tax')?.amount,
    40_000_000
  );
  assert.equal(
    legacy.breakdown.find(i => i.id === 'national-housing-bond')?.amount,
    calculateNationalHousingBond(350_000_000, true)
  );
});

test('calculateNationalHousingBondBreakdown은 매입액과 예상 할인 손실을 분리해 반환하고 기본 할인율은 12%다', () => {
  const metro = calculateNationalHousingBondBreakdown(490_000_000, true);
  const customRate = calculateNationalHousingBondBreakdown(
    490_000_000,
    true,
    0.1
  );

  assert.equal(DEFAULT_NATIONAL_HOUSING_BOND_DISCOUNT_RATE, 0.12);
  assert.deepEqual(metro, {
    purchaseRate: 0.026,
    purchaseAmount: 12_740_000,
    discountRate: 0.12,
    discountLoss: 1_528_800,
  });
  assert.equal(
    metro.discountLoss,
    calculateNationalHousingBond(490_000_000, true)
  );
  assert.deepEqual(customRate, {
    purchaseRate: 0.026,
    purchaseAmount: 12_740_000,
    discountRate: 0.1,
    discountLoss: 1_274_000,
  });
});

test('manifest에 숫자형 FAQ가 2개 이상 추가되어 있다', () => {
  const numericFaqs = HOME_BUYING_FUNDS_CALCULATOR_MANIFEST.faq.filter(item =>
    /\d+억|\d+만/.test(item.question)
  );
  assert.ok(numericFaqs.length >= 2);
});
