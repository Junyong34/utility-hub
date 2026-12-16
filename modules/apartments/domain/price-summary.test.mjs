import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildPriceSummary,
  computePricePerPyeongManWon,
  formatCompactKoreanWon,
  formatShortContractDate,
  isDirectDeal,
  splitFacilityChips,
} from './price-summary.ts';

function makeSale(id, contractDate, priceWon, floor = 10, area = 84.95) {
  return {
    id,
    contractDate,
    exclusiveAreaM2: area,
    floor,
    priceWon,
    status: 'active',
  };
}

test('buildPriceSummary switches displayMode by trade count (0, 1-2, 3-4, 5+) and detects single-price and 6+ more toggle', () => {
  const empty = buildPriceSummary([], 'complete');
  assert.equal(empty.displayMode, 'empty');
  assert.equal(empty.hasMoreTrades, false);

  const listOnly = buildPriceSummary(
    [
      makeSale('s1', '2026-11-10', 900_000_000),
      makeSale('s2', '2026-10-10', 900_000_000),
    ],
    'complete'
  );
  assert.equal(listOnly.displayMode, 'list-only');
  assert.equal(listOnly.isSinglePrice, true);
  assert.equal(listOnly.minPriceWon, 900_000_000);
  assert.equal(listOnly.maxPriceWon, 900_000_000);

  const rangeAndList = buildPriceSummary(
    [
      makeSale('s1', '2026-11-10', 1_000_000_000),
      makeSale('s2', '2026-11-10', 980_000_000),
      makeSale('s3', '2026-09-10', 950_000_000),
    ],
    'complete'
  );
  assert.equal(rangeAndList.displayMode, 'range-and-list');
  assert.equal(rangeAndList.isSinglePrice, false);
  assert.equal(rangeAndList.sameDayCount, 2);
  assert.equal(rangeAndList.sameDayMinPriceWon, 980_000_000);
  assert.equal(rangeAndList.sameDayMaxPriceWon, 1_000_000_000);
  assert.equal(rangeAndList.hasMoreTrades, false);

  const sixRecords = Array.from({ length: 6 }, (_, i) =>
    makeSale(`s${i}`, `2026-0${i + 1}-10`, 900_000_000 + i * 10_000_000)
  );
  const chartAndList = buildPriceSummary(sixRecords, 'complete');
  assert.equal(chartAndList.displayMode, 'chart-range-and-list');
  assert.equal(chartAndList.hasMoreTrades, true);
  assert.equal(chartAndList.canConfirm12mRange, true);

  const partialNoBaseline = buildPriceSummary(sixRecords, 'partial', false);
  assert.equal(partialNoBaseline.canConfirm12mRange, false);
});

test('splitFacilityChips separates K-apt parenthesized school and convenience strings into clean chips', () => {
  assert.deepEqual(
    splitFacilityChips(
      '초등학교(탑산초등학교) 중학교(성재중학교) 고등학교(영등포공업고등학교)'
    ),
    [
      '초등학교(탑산초등학교)',
      '중학교(성재중학교)',
      '고등학교(영등포공업고등학교)',
    ]
  );
  assert.deepEqual(
    splitFacilityChips(
      '관공서(가양2동주민센터) 병원(마곡 이대병원) 백화점(NC백화점) 대형상가(홈플러스) 공원(구암근린공원)'
    ),
    [
      '관공서(가양2동주민센터)',
      '병원(마곡 이대병원)',
      '백화점(NC백화점)',
      '대형상가(홈플러스)',
      '공원(구암근린공원)',
    ]
  );
  assert.deepEqual(splitFacilityChips('9호선 양천향교역'), [
    '9호선 양천향교역',
  ]);
});

test('compact won, short contract date, pyeong price, and direct-deal helpers format sales metadata accurately', () => {
  assert.equal(formatCompactKoreanWon(0), '0원');
  assert.equal(formatCompactKoreanWon(438_333_441), '4억 3,833만');
  assert.equal(formatCompactKoreanWon(1_909_661), '191만');
  assert.equal(formatCompactKoreanWon(600_000_000), '6억');
  assert.equal(formatCompactKoreanWon(808_000_000), '8억 800만');
  assert.equal(formatCompactKoreanWon(-12_500_000), '-1,250만');

  assert.equal(formatShortContractDate('2026-12-14'), '26.12.14');
  assert.equal(formatShortContractDate('invalid'), 'invalid');

  // 808,000,000 / (59.34 / 3.3058) / 10,000 ≈ 4501
  assert.equal(computePricePerPyeongManWon(808_000_000, 59.34), 4501);
  assert.equal(computePricePerPyeongManWon(0, 59.34), null);

  assert.equal(isDirectDeal('직거래'), true);
  assert.equal(isDirectDeal('중개거래'), false);
  assert.equal(isDirectDeal(undefined), false);
});
