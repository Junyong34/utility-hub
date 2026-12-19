import assert from 'node:assert/strict';
import test from 'node:test';

import { resolveHousingRegion } from '../../../housing-region/public.ts';
import { calculateHomeBuyingFunds } from '../../home-buying-funds-calculator/public.ts';
import {
  ACQUISITION_TAX_CALCULATOR_MANIFEST,
  buildHomeBuyingFundsHandoffPath,
  calculateAcquisitionTaxBreakdown,
  mapHousesAfterToOwnedHouseCount,
  toHomeBuyingTaxInput,
} from '../public.ts';

function findBreakdownAmount(result, id) {
  return result.breakdown.find(item => item.id === id)?.amount;
}

test('취득 후 보유 주택 수(1/2/3/4+)는 취득 전 보유 주택 수(0/1/2/3)로 매핑된다', () => {
  assert.deepEqual(
    ['1', '2', '3', '4+'].map(mapHousesAfterToOwnedHouseCount),
    [0, 1, 2, 3]
  );
});

test('소재지 조정대상지역 여부는 region.isTaxAdjusted를 사용한다', () => {
  const adjustedRegion = resolveHousingRegion('11680'); // 서울 강남구
  const nonAdjustedRegion = resolveHousingRegion('28185'); // 인천 연수구

  assert.ok(adjustedRegion);
  assert.ok(nonAdjustedRegion);

  const adjustedInput = toHomeBuyingTaxInput({
    salePrice: 900_000_000,
    regionCode: '11680',
    isOver85m2: false,
    housesAfter: '2',
    isFirstTime: false,
    isTempTwoHouse: false,
  });
  const nonAdjustedInput = toHomeBuyingTaxInput({
    salePrice: 900_000_000,
    regionCode: '28185',
    isOver85m2: false,
    housesAfter: '2',
    isFirstTime: false,
    isTempTwoHouse: false,
  });

  assert.equal(
    adjustedInput.homeBuyingInput.isAdjustedArea,
    adjustedRegion.isTaxAdjusted
  );
  assert.equal(
    nonAdjustedInput.homeBuyingInput.isAdjustedArea,
    nonAdjustedRegion.isTaxAdjusted
  );
});

test('동일 입력이면 주택 구입 비용 계산기의 취득세·지방교육세·농특세 합계와 일치한다', () => {
  const scenarios = [
    {
      name: '1주택 5억 서울 85㎡ 이하 일반',
      input: {
        salePrice: 500_000_000,
        regionCode: '11110',
        isOver85m2: false,
        housesAfter: '1',
        isFirstTime: false,
        isTempTwoHouse: false,
      },
    },
    {
      name: '1주택 8억 서울 85㎡ 초과 생애최초 (지방교육세 감면 전 과세표준 검증)',
      input: {
        salePrice: 800_000_000,
        regionCode: '11680',
        isOver85m2: true,
        housesAfter: '1',
        isFirstTime: true,
        isTempTwoHouse: false,
      },
    },
    {
      name: '2주택 9억 조정대상지역(화성 동탄구) 85㎡ 이하',
      input: {
        salePrice: 900_000_000,
        regionCode: '41597',
        isOver85m2: false,
        housesAfter: '2',
        isFirstTime: false,
        isTempTwoHouse: false,
      },
    },
    {
      name: '일시적 2주택 9억 조정대상지역 85㎡ 초과',
      input: {
        salePrice: 900_000_000,
        regionCode: '11680',
        isOver85m2: true,
        housesAfter: '2',
        isFirstTime: false,
        isTempTwoHouse: true,
      },
    },
    {
      name: '2주택 7억 비조정지역(인천 연수구) 85㎡ 이하',
      input: {
        salePrice: 700_000_000,
        regionCode: '28185',
        isOver85m2: false,
        housesAfter: '2',
        isFirstTime: false,
        isTempTwoHouse: false,
      },
    },
    {
      name: '3주택 10억 비조정지역 85㎡ 초과',
      input: {
        salePrice: 1_000_000_000,
        regionCode: '28185',
        isOver85m2: true,
        housesAfter: '3',
        isFirstTime: false,
        isTempTwoHouse: false,
      },
    },
    {
      name: '4주택+ 10억 조정대상지역 85㎡ 초과',
      input: {
        salePrice: 1_000_000_000,
        regionCode: '11680',
        isOver85m2: true,
        housesAfter: '4+',
        isFirstTime: false,
        isTempTwoHouse: false,
      },
    },
  ];

  for (const scenario of scenarios) {
    const standalone = calculateAcquisitionTaxBreakdown(scenario.input);
    const { homeBuyingInput } = toHomeBuyingTaxInput(scenario.input);
    const fundsResult = calculateHomeBuyingFunds(homeBuyingInput);

    const fundsAcqTax = findBreakdownAmount(fundsResult, 'acquisition-tax');
    const fundsEduTax = findBreakdownAmount(fundsResult, 'local-education-tax');
    const fundsRuralTax = findBreakdownAmount(fundsResult, 'rural-special-tax');
    const fundsTaxTotal = fundsAcqTax + fundsEduTax + fundsRuralTax;

    assert.equal(
      standalone.acquisitionTax,
      fundsAcqTax,
      `${scenario.name}: 취득세 불일치`
    );
    assert.equal(
      standalone.localEducationTax,
      fundsEduTax,
      `${scenario.name}: 지방교육세 불일치`
    );
    assert.equal(
      standalone.ruralSpecialTax,
      fundsRuralTax,
      `${scenario.name}: 농어촌특별세 불일치`
    );
    assert.equal(
      standalone.totalTax,
      fundsTaxTotal,
      `${scenario.name}: 세금 합계 불일치`
    );
  }
});

test('생애최초 감면을 받아도 지방교육세는 감면 전 산출세액의 10%로 계산된다', () => {
  const result = calculateAcquisitionTaxBreakdown({
    salePrice: 800_000_000,
    regionCode: '11680',
    isOver85m2: true,
    housesAfter: '1',
    isFirstTime: true,
    isTempTwoHouse: false,
  });

  assert.equal(result.acquisitionTax, 16_640_000);
  assert.equal(result.localEducationTax, 1_864_000);
  assert.equal(result.ruralSpecialTax, 1_600_000);
  assert.equal(result.totalTax, 20_104_000);
  assert.equal(result.ruralSpecialTaxNeedsReview, true);
});

test('잔금일과 등기 예정일로 취득세 신고·납부 기한을 계산한다', () => {
  const sixtyDaysOnly = calculateAcquisitionTaxBreakdown({
    salePrice: 500_000_000,
    regionCode: '11110',
    isOver85m2: false,
    housesAfter: '1',
    isFirstTime: false,
    isTempTwoHouse: false,
    acquisitionDate: '2026-12-20',
  });
  const earlierRegistration = calculateAcquisitionTaxBreakdown({
    salePrice: 500_000_000,
    regionCode: '11110',
    isOver85m2: false,
    housesAfter: '1',
    isFirstTime: false,
    isTempTwoHouse: false,
    acquisitionDate: '2026-12-20',
    registrationDate: '2026-12-28',
  });

  assert.equal(sixtyDaysOnly.deadline?.dueDate, '2027-02-18');
  assert.equal(sixtyDaysOnly.deadline?.rule, 'sixty-days-from-acquisition');
  assert.equal(earlierRegistration.deadline?.dueDate, '2026-12-28');
  assert.equal(earlierRegistration.deadline?.rule, 'registration-filing');
});

test('비용계산기 연결 URL은 취득 후 주택 수를 취득 전 보유 주택 수로 변환해 전달한다', () => {
  const path = buildHomeBuyingFundsHandoffPath({
    salePrice: 900_000_000,
    regionCode: '41597', // 화성시 동탄구 (조정대상지역)
    isOver85m2: true,
    housesAfter: '2',
    isFirstTime: false,
    isTempTwoHouse: true,
    acquisitionDate: '2026-12-20',
  });
  const url = new URL(path, 'https://www.zento.kr');

  assert.equal(url.pathname, '/tools/home-buying-funds-calculator');
  assert.equal(url.searchParams.has('salePrice'), false);
  assert.equal(url.searchParams.get('regionCode'), '41597');
  assert.equal(url.searchParams.get('isAdjustedArea'), 'true');
  assert.equal(url.searchParams.get('ownedHouseCount'), '1');
  assert.equal(url.searchParams.get('isOver85m2'), 'true');
  assert.equal(url.searchParams.get('isTempTwoHouse'), 'true');
  assert.equal(url.searchParams.get('isFirstTime'), 'false');
  assert.equal(url.searchParams.get('acquisitionDate'), '2026-12-20');
});

test('manifest는 E8 숫자형 FAQ 3개 이상과 HowTo를 포함한다', () => {
  assert.ok((ACQUISITION_TAX_CALCULATOR_MANIFEST.faq?.length ?? 0) >= 3);
  assert.ok((ACQUISITION_TAX_CALCULATOR_MANIFEST.howTo?.length ?? 0) >= 3);
});

test('허가 전에 대금을 완납하면 세액은 유지하고 일반 신고기한 계산은 보류한다', () => {
  const input = {
    salePrice: 600_000_000,
    regionCode: '11500',
    isOver85m2: false,
    housesAfter: '1',
    isFirstTime: false,
    isTempTwoHouse: false,
    acquisitionDate: '2026-12-20',
    registrationDate: '2026-12-28',
  };
  const regular = calculateAcquisitionTaxBreakdown(input);
  const exception = calculateAcquisitionTaxBreakdown({
    ...input,
    paidBeforeLandPermit: true,
  });

  assert.equal(regular.deadline?.dueDate, '2026-12-28');
  assert.equal(exception.deadline, null);
  assert.equal(exception.totalTax, regular.totalTax);
});

test('허가 전 완납 거래를 비용 계산기로 보내는 URL에는 기한 계산용 날짜를 싣지 않는다', () => {
  const path = buildHomeBuyingFundsHandoffPath({
    salePrice: 600_000_000,
    regionCode: '11500',
    isOver85m2: false,
    housesAfter: '1',
    isFirstTime: false,
    isTempTwoHouse: false,
    acquisitionDate: '2026-12-20',
    registrationDate: '2026-12-28',
    paidBeforeLandPermit: true,
  });
  const { searchParams } = new URL(path, 'https://www.zento.kr');
  assert.equal(searchParams.has('paidBeforeLandPermit'), false);
  assert.equal(searchParams.has('acquisitionDate'), false);
  assert.equal(searchParams.has('registrationDate'), false);
});
