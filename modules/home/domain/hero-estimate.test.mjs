import assert from 'node:assert/strict';
import test from 'node:test';

import { calculateHomeBuyingFunds } from '../../tools/home-buying-funds-calculator/public.ts';
import {
  HOME_HERO_ASSUMPTION_LABEL,
  buildHomeHeroCostCalculatorHref,
  buildHomeHeroMortgageLimitHref,
  calculateHomeHeroExtraCosts,
} from './hero-estimate.ts';

test('returns null when salePrice is zero, negative, or non-finite', () => {
  assert.equal(calculateHomeHeroExtraCosts(0), null);
  assert.equal(calculateHomeHeroExtraCosts(-100_000_000), null);
  assert.equal(calculateHomeHeroExtraCosts(Number.NaN), null);
});

test('matches home-buying-funds-calculator breakdown and applies isMetro by region code', () => {
  const seoulEstimate = calculateHomeHeroExtraCosts(500_000_000, '11680');
  const incheonEstimate = calculateHomeHeroExtraCosts(500_000_000, '28185');
  const suwonEstimate = calculateHomeHeroExtraCosts(500_000_000, '41117');

  assert.ok(seoulEstimate);
  assert.ok(incheonEstimate);
  assert.ok(suwonEstimate);

  assert.equal(seoulEstimate.assumptionLabel, HOME_HERO_ASSUMPTION_LABEL);
  assert.equal(seoulEstimate.acquisitionTax, 5_000_000);
  assert.equal(seoulEstimate.localEducationTax, 500_000);
  assert.equal(seoulEstimate.contractStampTax, 150_000);
  assert.equal(seoulEstimate.taxesTotal, 5_650_000);
  assert.equal(seoulEstimate.brokerageFee, 2_200_000);
  assert.equal(
    seoulEstimate.totalExtraCosts,
    seoulEstimate.taxesTotal + seoulEstimate.otherCostsTotal
  );

  // 인천은 방공제 overconcentration이지만 채권은 특별시·광역시(isMetro=true) 요율을 쓴다.
  assert.equal(incheonEstimate.region?.defenseFundZone, 'overconcentration');
  assert.equal(incheonEstimate.region?.isMetro, true);
  assert.equal(
    incheonEstimate.nationalHousingBond,
    seoulEstimate.nationalHousingBond
  );

  // 경기 수원시 영통구는 그 외 지역(isMetro=false) 채권 요율을 쓴다.
  assert.equal(suwonEstimate.region?.isTaxAdjusted, true);
  assert.equal(suwonEstimate.region?.isMetro, false);
  assert.ok(
    suwonEstimate.nationalHousingBond < seoulEstimate.nationalHousingBond
  );

  // 비용계산기 본 함수와 결과 합계가 일치한다.
  const direct = calculateHomeBuyingFunds({
    purchaseType: 'resale',
    salePrice: 500_000_000,
    loanAmount: 0,
    currentCash: 0,
    downPaymentRatio: 10,
    hasDefenseFund: false,
    hasDownPaymentPaid: false,
    isAdjustedArea: true,
    houseCount: 0,
    isOver85m2: false,
    isFirstTime: false,
    acquisitionTaxReliefType: 'none',
    isTempTwoHouse: false,
    standardPrice: 350_000_000,
    regionCode: '11680',
    regionalType: 'seoul',
    brokerageFeePreset: 'auto',
    lawyerFeePreset: 'auto',
    cleaningFeePreset: 'none',
    movingFeePreset: 'small',
    interiorFeePreset: 'none',
    contingencyRatio: 5,
  });
  const directExtraCosts = direct.breakdown
    .filter(item => item.id !== 'down-payment' && item.id !== 'balance')
    .reduce((sum, item) => sum + item.amount, 0);
  assert.equal(seoulEstimate.totalExtraCosts, directExtraCosts);
  assert.equal(
    seoulEstimate.taxesTotal +
      seoulEstimate.brokerageFee +
      seoulEstimate.nonBrokerageOtherCostsTotal,
    seoulEstimate.totalExtraCosts
  );
  assert.equal(
    seoulEstimate.brokerageFee + seoulEstimate.nonBrokerageOtherCostsTotal,
    seoulEstimate.otherCostsTotal
  );
});

test('distinguishes exclusiveAreaM2 <= 85 vs > 85 and updates assumptionLabel and taxes', () => {
  const under85 = calculateHomeHeroExtraCosts(700_000_000, '11680', {
    exclusiveAreaM2: 84.99,
  });
  const over85 = calculateHomeHeroExtraCosts(700_000_000, '11680', {
    exclusiveAreaM2: 85.01,
  });
  const explicitOver = calculateHomeHeroExtraCosts(700_000_000, '11680', {
    isOver85m2: true,
  });

  assert.ok(under85 && over85 && explicitOver);
  assert.equal(
    under85.assumptionLabel,
    '무주택→1주택, 전용 84.99㎡(85㎡ 이하), 감면 미적용'
  );
  assert.equal(
    over85.assumptionLabel,
    '무주택→1주택, 전용 85.01㎡(85㎡ 초과), 감면 미적용'
  );
  assert.equal(
    explicitOver.assumptionLabel,
    '무주택→1주택, 85㎡ 초과, 감면 미적용'
  );
  assert.ok(over85.taxesTotal > under85.taxesTotal);
  assert.equal(over85.taxesTotal, explicitOver.taxesTotal);
  assert.equal(
    over85.taxesTotal +
      over85.brokerageFee +
      over85.nonBrokerageOtherCostsTotal,
    over85.totalExtraCosts
  );
});

test('builds cost and mortgage-limit handoff hrefs with valid regionCode only and without salePrice', () => {
  const costHref = buildHomeHeroCostCalculatorHref('11680');
  const limitHref = buildHomeHeroMortgageLimitHref('invalid-code');

  assert.equal(
    costHref,
    '/tools/home-buying-funds-calculator?regionCode=11680'
  );
  assert.equal(limitHref, '/tools/mortgage-limit-calculator');
  assert.equal(
    new URL(costHref, 'https://www.zento.kr').searchParams.has('salePrice'),
    false
  );
  assert.equal(
    new URL(limitHref, 'https://www.zento.kr').searchParams.has('salePrice'),
    false
  );
  assert.equal(
    buildHomeHeroMortgageLimitHref('11680'),
    '/tools/mortgage-limit-calculator?regionCode=11680'
  );
  assert.equal(
    buildHomeHeroCostCalculatorHref('  '),
    '/tools/home-buying-funds-calculator'
  );
});
