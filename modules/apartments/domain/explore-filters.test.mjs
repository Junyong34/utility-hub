import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildApartmentAreaGroups,
  buildQuickBandSummaries,
} from './area-groups.ts';
import {
  DEFAULT_EXPLORE_FILTER_STATE,
  filterAndSortApartments,
  formatPriceRangeChipLabel,
  formatTenMillionAmountKorean,
  parseTenMillionSingleValue,
  selectDetailSaleForEntry,
  selectRepresentativeSaleForComplex,
  validateTenMillionPriceDraft,
  wonToTenMillionInput,
} from './explore-filters.ts';

function makeComplexSummary({
  id,
  name,
  legalDong = '마곡동',
  households,
  approvalYear,
  records = [],
  salesCoverageState = 'complete',
  salesHasCompleteBaseline = true,
}) {
  const activeRecords = records.filter(r => r.status !== 'cancelled');
  const groups = buildApartmentAreaGroups(activeRecords);
  const quickBands = buildQuickBandSummaries(activeRecords);

  return {
    id,
    name,
    districtCode: '11500',
    sidoName: '서울특별시',
    districtName: '강서구',
    legalDong,
    roadAddress: `서울특별시 강서구 ${legalDong} 1`,
    jibunAddress: `서울특별시 강서구 ${legalDong} 1`,
    ...(households !== undefined ? { households } : {}),
    ...(approvalYear !== undefined ? { approvalYear } : {}),
    coordinates: null,
    coordinateStatus: 'missing',
    recentSaleSummary: activeRecords[0]
      ? {
          count12m: activeRecords.length,
          latestContractDate: activeRecords[0].contractDate,
          latestAreaM2: activeRecords[0].exclusiveAreaM2,
          latestPriceWon: activeRecords[0].priceWon,
        }
      : null,
    saleStatus:
      salesCoverageState === 'partial' && !salesHasCompleteBaseline
        ? 'partial'
        : activeRecords.length > 0
          ? 'fresh'
          : 'empty',
    salesCoverageState,
    salesHasCompleteBaseline,
    salesAsOfDate: '2026-12-15',
    areaGroupSummaries: groups.map(g => ({
      groupKey: g.groupKey,
      label: g.label,
      band: g.band,
      minAreaM2: g.minAreaM2,
      maxAreaM2: g.maxAreaM2,
      latestContractDate: g.latestContractDate,
      latestDaySales: g.latestDaySales,
    })),
    quickBandSummaries: quickBands,
    managementFeeStatus: 'missing',
    isSampleData: false,
  };
}

test('Magok Byeoksan selects 84.97m2 10.15B under 84 band + 12B cap even when latest overall sale is 114.96m2 11.1B', () => {
  const byeoksan = makeComplexSummary({
    id: 'kapt-A15721005',
    name: '마곡벽산',
    legalDong: '마곡동',
    households: 394,
    approvalYear: 2002,
    records: [
      {
        id: 'b-114',
        contractDate: '2026-10-27',
        exclusiveAreaM2: 114.96,
        floor: 10,
        priceWon: 1_110_000_000,
        status: 'active',
      },
      {
        id: 'b-84',
        contractDate: '2026-10-24',
        exclusiveAreaM2: 84.97,
        floor: 2,
        priceWon: 1_015_000_000,
        status: 'active',
      },
      {
        id: 'b-59',
        contractDate: '2026-09-23',
        exclusiveAreaM2: 59.98,
        floor: 13,
        priceWon: 920_000_000,
        status: 'active',
      },
    ],
  });

  const rep = selectRepresentativeSaleForComplex(byeoksan, {
    ...DEFAULT_EXPLORE_FILTER_STATE,
    areaFilter: 'band-84',
    maxPriceWon: 1_200_000_000,
  });

  assert.ok(rep);
  assert.equal(rep.id, 'b-84');
  assert.equal(rep.exclusiveAreaM2, 84.97);
  assert.equal(rep.priceWon, 1_015_000_000);
});

test('price filter checks only latest contract day per group and does not fall back to older cheaper trades', () => {
  const overBudgetLatest = makeComplexSummary({
    id: 'c-over',
    name: '최근고가단지',
    households: 500,
    approvalYear: 2018,
    records: [
      {
        id: 'latest-expensive',
        contractDate: '2026-11-20',
        exclusiveAreaM2: 84.95,
        floor: 10,
        priceWon: 1_300_000_000,
        status: 'active',
      },
      {
        id: 'older-cheap',
        contractDate: '2026-02-10',
        exclusiveAreaM2: 84.95,
        floor: 2,
        priceWon: 1_100_000_000,
        status: 'active',
      },
    ],
  });

  const sameDaySplit = makeComplexSummary({
    id: 'c-sameday',
    name: '당일복수단지',
    households: 500,
    approvalYear: 2018,
    records: [
      {
        id: 'same-high',
        contractDate: '2026-11-20',
        exclusiveAreaM2: 84.95,
        floor: 15,
        priceWon: 1_250_000_000,
        status: 'active',
      },
      {
        id: 'same-fit',
        contractDate: '2026-11-20',
        exclusiveAreaM2: 84.95,
        floor: 4,
        priceWon: 1_200_000_000,
        status: 'active',
      },
    ],
  });

  const result = filterAndSortApartments(
    [overBudgetLatest, sameDaySplit],
    {
      ...DEFAULT_EXPLORE_FILTER_STATE,
      areaFilter: 'gt60-le85',
      minPriceWon: 1_000_000_000,
      maxPriceWon: 1_200_000_000,
    },
    2026
  );

  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].complex.id, 'c-sameday');
  assert.equal(result.items[0].representativeSale?.id, 'same-fit');
});

test('filterAndSortApartments counts missing info once per complex and judges partly collected sales by the trades already received', () => {
  const completeCheap = makeComplexSummary({
    id: 'c1',
    name: '가단지',
    households: 800,
    approvalYear: 2020,
    records: [
      {
        id: 's1',
        contractDate: '2026-11-01',
        exclusiveAreaM2: 84.9,
        floor: 5,
        priceWon: 900_000_000,
        status: 'active',
      },
    ],
  });

  const missingBothMeta = makeComplexSummary({
    id: 'c2',
    name: '나단지',
    households: undefined,
    approvalYear: undefined,
    records: [
      {
        id: 's2',
        contractDate: '2026-11-10',
        exclusiveAreaM2: 84.9,
        floor: 7,
        priceWon: 800_000_000,
        status: 'active',
      },
    ],
  });

  const incompleteSales = makeComplexSummary({
    id: 'c3',
    name: '다단지',
    households: 600,
    approvalYear: 2019,
    salesCoverageState: 'partial',
    salesHasCompleteBaseline: false,
    records: [
      {
        id: 's3',
        contractDate: '2026-12-01',
        exclusiveAreaM2: 84.9,
        floor: 9,
        priceWon: 850_000_000,
        status: 'active',
      },
    ],
  });

  const filtered = filterAndSortApartments(
    [completeCheap, missingBothMeta, incompleteSales],
    {
      ...DEFAULT_EXPLORE_FILTER_STATE,
      minHouseholds: 500,
      maxAgeYears: 10,
      maxPriceWon: 1_200_000_000,
      sortBy: 'price-asc',
    },
    2026
  );

  assert.deepEqual(
    filtered.items.map(i => [i.complex.id, i.representativeSale?.id]),
    [
      ['c3', 's3'],
      ['c1', 's1'],
    ]
  );
  // c2는 세대수와 준공연도가 모두 없지만 한 곳으로 센다.
  assert.equal(filtered.excludedMissingCount, 1);
});

test('partly collected complex counts as missing under a price cap only when no trade was received', () => {
  const partial = {
    salesCoverageState: 'partial',
    salesHasCompleteBaseline: false,
  };
  const withoutTrades = makeComplexSummary({
    id: 'unknown',
    name: '거래를 받지 못한 단지',
    ...partial,
  });
  const overBudget = makeComplexSummary({
    id: 'over',
    name: '예산을 넘는 단지',
    ...partial,
    records: [
      {
        id: 'over-sale',
        contractDate: '2026-12-01',
        exclusiveAreaM2: 84.9,
        floor: 9,
        priceWon: 850_000_000,
        status: 'active',
      },
    ],
  });

  assert.deepEqual(
    filterAndSortApartments([withoutTrades, overBudget], {
      ...DEFAULT_EXPLORE_FILTER_STATE,
      maxPriceWon: 520_000_000,
    }),
    { items: [], excludedMissingCount: 1 }
  );
});

test('selectDetailSaleForEntry matches exact saleId or flags stale-sale when card trade is missing in detail', () => {
  const detail = {
    sales: {
      status: 'fresh',
      asOfDate: '2026-12-15',
      sourceLabel: '국토교통부',
      coverage: {
        state: 'complete',
        requestedMonths: ['202611'],
        succeededMonths: ['202611'],
        failedMonths: [],
        lastCompleteAsOfDate: '2026-12-15',
      },
      exclusiveAreasM2: [84.97],
      excludedCancelledCount: 0,
      records: [
        {
          id: 'b-84',
          contractDate: '2026-10-24',
          exclusiveAreaM2: 84.97,
          floor: 2,
          priceWon: 1_015_000_000,
          status: 'active',
        },
      ],
    },
  };

  const matched = selectDetailSaleForEntry(detail, 'b-84');
  assert.equal(matched.status, 'matched');
  assert.equal(matched.sale?.id, 'b-84');

  const stale = selectDetailSaleForEntry(detail, 'missing-sale-id');
  assert.equal(stale.status, 'stale-sale');
});

test('ten-million-won parser validates bounds, rounding boundaries, reversals, and round-trips cleanly', () => {
  assert.deepEqual(validateTenMillionPriceDraft('', ''), {
    valid: true,
    minPriceWon: null,
    maxPriceWon: null,
  });
  assert.deepEqual(validateTenMillionPriceDraft('', '90'), {
    valid: true,
    minPriceWon: null,
    maxPriceWon: 900_000_000,
  });
  assert.deepEqual(validateTenMillionPriceDraft('95', '120'), {
    valid: true,
    minPriceWon: 950_000_000,
    maxPriceWon: 1_200_000_000,
  });
  assert.deepEqual(validateTenMillionPriceDraft('101', '102'), {
    valid: true,
    minPriceWon: 1_010_000_000,
    maxPriceWon: 1_020_000_000,
  });

  // 101~102(10억 1천만~10억 2천만) 범위가 10억 1,500만 원 거래를 정확히 포함한다.
  const byeoksan = makeComplexSummary({
    id: 'kapt-A15721005',
    name: '마곡벽산',
    records: [
      {
        id: 'b-84',
        contractDate: '2026-10-24',
        exclusiveAreaM2: 84.97,
        floor: 2,
        priceWon: 1_015_000_000,
        status: 'active',
      },
    ],
  });
  const rangeResult = validateTenMillionPriceDraft('101', '102');
  assert.equal(rangeResult.valid, true);
  if (rangeResult.valid) {
    const rep = selectRepresentativeSaleForComplex(byeoksan, {
      areaFilter: 'band-84',
      minPriceWon: rangeResult.minPriceWon,
      maxPriceWon: rangeResult.maxPriceWon,
    });
    assert.equal(rep?.id, 'b-84');
  }

  // 음수, 소수, 비숫자, 범위 초과, 역전 오류 사유 반환
  assert.equal(parseTenMillionSingleValue('-10').valid, false);
  assert.equal(parseTenMillionSingleValue('9.5').valid, false);
  assert.equal(parseTenMillionSingleValue('abc').valid, false);
  assert.equal(parseTenMillionSingleValue('999999').valid, false);
  const reversed = validateTenMillionPriceDraft('130', '120');
  assert.equal(reversed.valid, false);

  // 변환 왕복 및 표시 문구
  assert.equal(wonToTenMillionInput(null), '');
  assert.equal(wonToTenMillionInput(950_000_000), '95');
  assert.equal(formatTenMillionAmountKorean(95), '9억 5천만 원');
  assert.equal(formatTenMillionAmountKorean(90), '9억 원');
  assert.equal(formatPriceRangeChipLabel(null, 900_000_000), '9억 이하');
  assert.equal(
    formatPriceRangeChipLabel(950_000_000, 1_200_000_000),
    '9억 5천만~12억'
  );
});
