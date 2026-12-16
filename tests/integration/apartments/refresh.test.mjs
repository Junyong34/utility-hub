import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  getApartmentDetail,
  refreshApartmentData,
  searchApartments,
} from '../../../modules/apartments/server.ts';

function withTempDir(callback) {
  const dir = mkdtempSync(path.join(tmpdir(), 'zento-apt-refresh-'));
  try {
    return callback(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('refreshApartmentData collects D1+D2 via fake HTTP, writes atomic JSON, deduplicates on rerun, and preserves prior file on failure', async () => {
  await withTempDir(async dir => {
    const outputPath = path.join(dir, 'magok-complexes.json');

    const fakeFetch = async input => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('getSigunguAptList4')) {
        return new Response(
          JSON.stringify({
            response: {
              header: { resultCode: '00' },
              body: {
                totalCount: 2,
                items: [
                  {
                    kaptCode: 'A1001',
                    kaptName: '마곡엠밸리7단지',
                    bjdCode: '1150010500',
                    as1: '서울특별시',
                    as2: '강서구',
                    as3: '마곡동',
                  },
                  {
                    kaptCode: 'A9999',
                    kaptName: '화곡제외단지',
                    bjdCode: '1150010300',
                    as1: '서울특별시',
                    as2: '강서구',
                    as3: '화곡동',
                  },
                ],
              },
            },
          }),
          { status: 200 }
        );
      }

      if (url.pathname.endsWith('getAphusBassInfoV6')) {
        return new Response(
          JSON.stringify({
            response: {
              header: { resultCode: '00' },
              body: {
                item: {
                  kaptCode: 'A1001',
                  kaptName: '마곡엠밸리7단지',
                  kaptAddr: '서울특별시 강서구 마곡동 742',
                  doroJuso: '서울특별시 강서구 마곡중앙5로 22',
                  bjdCode: '1150010500',
                  codeHeatNm: '지역난방',
                  kaptDongCnt: '8',
                  kaptdaCnt: 520,
                  kaptUsedate: '20140615',
                },
              },
            },
          }),
          { status: 200 }
        );
      }

      return new Response(
        JSON.stringify({
          response: {
            header: { resultCode: '00' },
            body: {
              item: {
                kaptCode: 'A1001',
                kaptdPcnt: '10',
                kaptdPcntu: '620',
                subwayLine: '9호선, 공항철도',
                subwayStation: '마곡나루역',
                kaptdWtimesub: '5분이내',
                educationFacility: '초등학교(공진초)',
              },
            },
          },
        }),
        { status: 200 }
      );
    };

    const firstRun = await refreshApartmentData({
      districtCode: '11500',
      regionLabel: '서울 강서구 마곡나루역 주변',
      legalDongs: ['마곡동', '방화동', '가양동', '공항동'],
      outputPath,
      serviceKey: 'test-key',
      fetchImpl: fakeFetch,
      now: new Date('2026-12-15T06:00:00Z'),
    });

    assert.equal(firstRun.ok, true);
    assert.equal(firstRun.complexCount, 1);

    const searchRes = await searchApartments({
      query: '마곡 엠밸리',
      datasetPath: outputPath,
      allowSampleData: false,
    });
    assert.equal(searchRes.mode, 'collected');
    assert.equal(searchRes.complexes.length, 1);
    assert.equal(searchRes.complexes[0].isSampleData, false);
    assert.equal(searchRes.complexes[0].id, 'kapt-A1001');

    const detailRes = await getApartmentDetail('kapt-A1001', {
      datasetPath: outputPath,
      allowSampleData: false,
    });
    assert.ok(detailRes !== null);
    assert.equal(detailRes.mode, 'collected');
    assert.equal(
      detailRes.complex.roadAddress,
      '서울특별시 강서구 마곡중앙5로 22'
    );
    assert.ok(detailRes.complex.parkingInfo?.includes('630'));

    // 재수집해도 단지 수가 늘지 않음
    const secondRun = await refreshApartmentData({
      districtCode: '11500',
      regionLabel: '서울 강서구 마곡나루역 주변',
      legalDongs: ['마곡동', '방화동', '가양동', '공항동'],
      outputPath,
      serviceKey: 'test-key',
      fetchImpl: fakeFetch,
      now: new Date('2026-12-15T07:00:00Z'),
    });
    assert.equal(secondRun.ok, true);
    assert.equal(secondRun.complexCount, 1);

    // D1 전체 실패 시 직전 정상 파일 보존
    const beforeFailure = readFileSync(outputPath, 'utf8');
    const failedRun = await refreshApartmentData({
      districtCode: '11500',
      regionLabel: '서울 강서구 마곡나루역 주변',
      legalDongs: ['마곡동', '방화동', '가양동', '공항동'],
      outputPath,
      serviceKey: 'test-key',
      fetchImpl: async () => new Response('forbidden', { status: 403 }),
    });
    assert.equal(failedRun.ok, false);
    assert.equal(readFileSync(outputPath, 'utf8'), beforeFailure);
  });
});

test('repository falls back safely when dataset file is malformed and allowSampleData is false', async () => {
  await withTempDir(async dir => {
    const brokenPath = path.join(dir, 'broken.json');
    writeFileSync(brokenPath, '{not-json', 'utf8');

    const res = await searchApartments({
      query: '',
      datasetPath: brokenPath,
      allowSampleData: false,
    });
    assert.equal(res.mode, 'unavailable');
    assert.deepEqual(res.complexes, []);
  });
});

test('refreshApartmentData collects D3 sales across months, excludes cancelled rows, preserves prior sales as delayed on full D3 failure, and supports skipComplexRefresh', async () => {
  await withTempDir(async dir => {
    const outputPath = path.join(dir, 'magok-with-sales.json');
    let failSales = false;

    const fakeFetch = async input => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('getSigunguAptList4')) {
        return new Response(
          JSON.stringify({
            response: {
              header: { resultCode: '00' },
              body: {
                totalCount: 2,
                items: [
                  {
                    kaptCode: 'A1001',
                    kaptName: '마곡엠밸리7단지',
                    bjdCode: '1150010500',
                    as1: '서울특별시',
                    as2: '강서구',
                    as3: '마곡동',
                  },
                  {
                    kaptCode: 'A1002',
                    kaptName: '마곡거래없음단지',
                    bjdCode: '1150010500',
                    as1: '서울특별시',
                    as2: '강서구',
                    as3: '마곡동',
                  },
                ],
              },
            },
          }),
          { status: 200 }
        );
      }

      if (url.pathname.endsWith('getAphusBassInfoV6')) {
        const kaptCode = url.searchParams.get('kaptCode');
        return new Response(
          JSON.stringify({
            response: {
              header: { resultCode: '00' },
              body: {
                item: {
                  kaptCode,
                  kaptName:
                    kaptCode === 'A1001'
                      ? '마곡엠밸리7단지'
                      : '마곡거래없음단지',
                  kaptAddr:
                    kaptCode === 'A1001'
                      ? '서울특별시 강서구 마곡동 742'
                      : '서울특별시 강서구 마곡동 799',
                  doroJuso:
                    kaptCode === 'A1001'
                      ? '서울특별시 강서구 마곡중앙5로 22'
                      : '서울특별시 강서구 마곡중앙로 99',
                  bjdCode: '1150010500',
                  kaptdaCnt: 520,
                  kaptUsedate: '20140615',
                },
              },
            },
          }),
          { status: 200 }
        );
      }

      if (url.pathname.endsWith('getAphusDtlInfoV6')) {
        return new Response(
          JSON.stringify({
            response: {
              header: { resultCode: '00' },
              body: {
                item: {
                  kaptCode: url.searchParams.get('kaptCode'),
                  kaptdPcnt: '10',
                  kaptdPcntu: '600',
                },
              },
            },
          }),
          { status: 200 }
        );
      }

      if (url.pathname.endsWith('getRTMSDataSvcAptTradeDev')) {
        if (failSales) {
          return new Response(
            '<OpenAPI_ServiceResponse><cmmMsgHeader><errMsg>SERVICE_ERROR</errMsg></cmmMsgHeader></OpenAPI_ServiceResponse>',
            { status: 500 }
          );
        }

        const dealYmd = url.searchParams.get('DEAL_YMD');
        if (dealYmd === '202611') {
          return new Response(
            JSON.stringify({
              response: {
                header: { resultCode: '000' },
                body: {
                  totalCount: 2,
                  items: {
                    item: [
                      {
                        aptSeq: '11500-700',
                        sggCd: 11500,
                        umdNm: '마곡동',
                        aptNm: '마곡엠밸리7단지',
                        jibun: '742',
                        bonbun: '0742',
                        bubun: '0000',
                        roadNm: '마곡중앙5로',
                        roadNmBonbun: '00022',
                        roadNmBubun: '00000',
                        buildYear: 2014,
                        dealYear: 2026,
                        dealMonth: 11,
                        dealDay: 18,
                        excluUseAr: 84.95,
                        floor: 11,
                        dealAmount: '158,000',
                        cdealType: ' ',
                        cdealDay: ' ',
                      },
                      {
                        aptSeq: '11500-700',
                        sggCd: 11500,
                        umdNm: '마곡동',
                        aptNm: '마곡엠밸리7단지',
                        jibun: '742',
                        bonbun: '0742',
                        bubun: '0000',
                        roadNm: '마곡중앙5로',
                        roadNmBonbun: '00022',
                        roadNmBubun: '00000',
                        buildYear: 2014,
                        dealYear: 2026,
                        dealMonth: 11,
                        dealDay: 19,
                        excluUseAr: 84.95,
                        floor: 12,
                        dealAmount: '162,000',
                        cdealType: 'O',
                        cdealDay: '26.11.21',
                      },
                    ],
                  },
                },
              },
            }),
            { status: 200 }
          );
        }

        return new Response(
          JSON.stringify({
            response: {
              header: { resultCode: '000' },
              body: { totalCount: 0, items: '' },
            },
          }),
          { status: 200 }
        );
      }

      return new Response('not-found', { status: 404 });
    };

    const collected = await refreshApartmentData({
      districtCode: '11500',
      regionLabel: '서울 강서구 마곡나루역 주변',
      legalDongs: ['마곡동', '방화동', '가양동', '공항동'],
      outputPath,
      includeSales: true,
      salesMonthCount: 2,
      serviceKey: 'test-key',
      fetchImpl: fakeFetch,
      now: new Date('2026-12-15T06:00:00Z'),
    });

    assert.equal(collected.ok, true);
    assert.equal(collected.salesMonthsFetched, 2);
    assert.equal(collected.salesMonthsFailed, 0);
    assert.equal(collected.salesMatchedRows, 2);
    assert.equal(collected.salesCancelledRows, 1);
    assert.equal(collected.complexesWithSales, 1);

    const searchRes = await searchApartments({
      query: '',
      datasetPath: outputPath,
      allowSampleData: false,
    });
    const sevenSummary = searchRes.complexes.find(c => c.id === 'kapt-A1001');
    const emptySummary = searchRes.complexes.find(c => c.id === 'kapt-A1002');
    assert.ok(sevenSummary?.recentSaleSummary);
    assert.equal(sevenSummary.recentSaleSummary.latestPriceWon, 1_580_000_000);
    assert.equal(sevenSummary.recentSaleSummary.count12m, 1);
    assert.equal(emptySummary?.recentSaleSummary, null);
    assert.equal(emptySummary?.saleStatus, 'empty');

    const detailRes = await getApartmentDetail('kapt-A1001', {
      datasetPath: outputPath,
      allowSampleData: false,
    });
    assert.equal(detailRes?.complex.sales.status, 'fresh');
    assert.equal(detailRes?.complex.sales.excludedCancelledCount, 1);
    assert.deepEqual(detailRes?.complex.sales.exclusiveAreasM2, [84.95]);

    // skipComplexRefresh + 전 월 D3 실패 시 기존 정상 거래가 delayed 상태로 보존됨
    failSales = true;
    const delayedRun = await refreshApartmentData({
      districtCode: '11500',
      regionLabel: '서울 강서구 마곡나루역 주변',
      legalDongs: ['마곡동', '방화동', '가양동', '공항동'],
      outputPath,
      includeSales: true,
      salesMonthCount: 2,
      skipComplexRefresh: true,
      serviceKey: 'test-key',
      fetchImpl: fakeFetch,
      now: new Date('2026-12-16T06:00:00Z'),
    });

    assert.equal(delayedRun.ok, true);
    assert.equal(delayedRun.salesMonthsFetched, 0);
    assert.equal(delayedRun.salesMonthsFailed, 2);

    const preservedDetail = await getApartmentDetail('kapt-A1001', {
      datasetPath: outputPath,
      allowSampleData: false,
    });
    assert.equal(preservedDetail?.complex.sales.status, 'delayed');
    assert.equal(preservedDetail?.complex.sales.records.length, 1);
    assert.equal(
      preservedDetail?.complex.sales.records[0].priceWon,
      1_580_000_000
    );
  });
});

test('refreshApartmentData collects D4-D6 management fees, marks partial when an item fails, and preserves prior fees as delayed on outage', async () => {
  await withTempDir(async dir => {
    const outputPath = path.join(dir, 'magok-with-fees.json');
    let failAllFees = false;

    const fakeFetch = async input => {
      const url = new URL(String(input));
      const op = url.pathname.split('/').pop();

      if (op === 'getSigunguAptList4') {
        return new Response(
          JSON.stringify({
            response: {
              header: { resultCode: '00' },
              body: {
                totalCount: 1,
                items: [
                  {
                    kaptCode: 'A1001',
                    kaptName: '마곡엠밸리7단지',
                    bjdCode: '1150010500',
                    as1: '서울특별시',
                    as2: '강서구',
                    as3: '마곡동',
                  },
                ],
              },
            },
          }),
          { status: 200 }
        );
      }

      if (op === 'getAphusBassInfoV6') {
        return new Response(
          JSON.stringify({
            response: {
              header: { resultCode: '00' },
              body: {
                item: {
                  kaptCode: 'A1001',
                  kaptName: '마곡엠밸리7단지',
                  kaptAddr: '서울특별시 강서구 마곡동 742',
                  doroJuso: '서울특별시 강서구 마곡중앙5로 22',
                  bjdCode: '1150010500',
                  kaptdaCnt: 500,
                  kaptUsedate: '20140615',
                },
              },
            },
          }),
          { status: 200 }
        );
      }

      if (op === 'getAphusDtlInfoV6') {
        return new Response(
          JSON.stringify({
            response: {
              header: { resultCode: '00' },
              body: {
                item: {
                  kaptCode: 'A1001',
                  kaptdPcnt: '10',
                  kaptdPcntu: '600',
                },
              },
            },
          }),
          { status: 200 }
        );
      }

      if (failAllFees) {
        return new Response('upstream error', { status: 500 });
      }

      const feeMap = {
        getHsmpLaborCostInfoV3: { pay: 30_000_000 },
        getHsmpOfcrkCostInfoV3: { officeSupply: 1_000_000 },
        getHsmpTaxdueInfoV3: { telCost: 200_000 },
        getHsmpCleaningCostInfoV3: { cleanCost: 20_000_000 },
        getHsmpGuardCostInfoV3: { guardCost: 20_000_000 },
        getHsmpDisinfectionCostInfoV3: { disinfCost: 500_000 },
        getHsmpElevatorMntncCostInfoV3: { elevCost: 3_000_000 },
        getHsmpRepairsCostInfoV3: { lrefCost1: 5_000_000 },
        getHsmpFacilityMntncCostInfoV3: { lrefCost2: 2_000_000 },
        getHsmpConsignManageFeeInfoV3: { manageCost: 1_000_000 },
        getHsmpHeatCostInfoV3: { heatC: 2_000_000, heatP: 1_000_000 },
        getHsmpHotWaterCostInfoV3: { waterHotC: 0, waterHotP: 5_000_000 },
        getHsmpGasRentalFeeInfoV3: { gasC: 0, gasP: 0 },
        getHsmpElectricityCostInfoV3: { electC: 3_000_000, electP: 20_000_000 },
        getHsmpWaterCostInfoV3: { waterCoolC: 500_000, waterCoolP: 8_500_000 },
        getHsmpMonthFeeInfoV3: { sLevy: 10_000_000 },
      };

      if (op && op in feeMap) {
        return new Response(
          JSON.stringify({
            response: {
              header: { resultCode: '00' },
              body: {
                item: {
                  kaptCode: 'A1001',
                  ...feeMap[op],
                },
              },
            },
          }),
          { status: 200 }
        );
      }

      return new Response('not-found', { status: 404 });
    };

    const collected = await refreshApartmentData({
      districtCode: '11500',
      regionLabel: '서울 강서구 마곡나루역 주변',
      legalDongs: ['마곡동', '방화동', '가양동', '공항동'],
      outputPath,
      includeManagementFees: true,
      managementFeeMonths: ['202610'],
      serviceKey: 'test-key',
      fetchImpl: fakeFetch,
      now: new Date('2026-12-15T06:00:00Z'),
    });

    assert.equal(collected.ok, true);
    assert.equal(collected.complexesWithManagementFees, 1);
    assert.equal(collected.managementFeePartialCount, 0);

    const detail = await getApartmentDetail('kapt-A1001', {
      datasetPath: outputPath,
      allowSampleData: false,
    });
    assert.equal(detail?.complex.managementFee.status, 'fresh');
    assert.equal(detail?.complex.managementFee.referenceMonth, '2026-10');
    assert.equal(detail?.complex.managementFee.canAutoConvert, false);
    assert.equal(detail?.complex.managementFee.items.length, 3);
    assert.equal(
      detail?.complex.managementFee.monthlyEstimatePerHouseholdWon,
      265_400
    );

    // 전 항목 장애 시 직전 정상 관리비를 delayed로 보존
    failAllFees = true;
    const delayedRun = await refreshApartmentData({
      districtCode: '11500',
      regionLabel: '서울 강서구 마곡나루역 주변',
      legalDongs: ['마곡동', '방화동', '가양동', '공항동'],
      outputPath,
      skipComplexRefresh: true,
      includeManagementFees: true,
      managementFeeMonths: ['202610'],
      serviceKey: 'test-key',
      fetchImpl: fakeFetch,
      now: new Date('2026-12-16T06:00:00Z'),
    });

    assert.equal(delayedRun.ok, true);
    assert.equal(delayedRun.managementFeeFailures, 1);

    const preserved = await getApartmentDetail('kapt-A1001', {
      datasetPath: outputPath,
      allowSampleData: false,
    });
    assert.equal(preserved?.complex.managementFee.status, 'delayed');
    assert.equal(preserved?.complex.managementFee.referenceMonth, '2026-10');
    assert.equal(preserved?.complex.managementFee.items.length, 3);
  });
});

test('refreshApartmentData preserves prior complete sales on partial month failure (1 month empty + 11 months failed) and exposes coverage in detail/search', async () => {
  await withTempDir(async dir => {
    const outputPath = path.join(dir, 'magok-partial-sales.json');
    let partialFailure = false;

    const fakeFetch = async input => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('getSigunguAptList4')) {
        return new Response(
          JSON.stringify({
            response: {
              header: { resultCode: '00' },
              body: {
                totalCount: 1,
                items: [
                  {
                    kaptCode: 'A1001',
                    kaptName: '마곡엠밸리7단지',
                    bjdCode: '1150010500',
                    as1: '서울특별시',
                    as2: '강서구',
                    as3: '마곡동',
                  },
                ],
              },
            },
          }),
          { status: 200 }
        );
      }

      if (url.pathname.endsWith('getAphusBassInfoV6')) {
        return new Response(
          JSON.stringify({
            response: {
              header: { resultCode: '00' },
              body: {
                item: {
                  kaptCode: 'A1001',
                  kaptName: '마곡엠밸리7단지',
                  kaptAddr: '서울특별시 강서구 마곡동 742',
                  doroJuso: '서울특별시 강서구 마곡중앙5로 22',
                  bjdCode: '1150010500',
                  kaptdaCnt: 520,
                  kaptUsedate: '20140615',
                },
              },
            },
          }),
          { status: 200 }
        );
      }

      if (url.pathname.endsWith('getAphusDtlInfoV6')) {
        return new Response(
          JSON.stringify({
            response: {
              header: { resultCode: '00' },
              body: { item: { kaptCode: 'A1001' } },
            },
          }),
          { status: 200 }
        );
      }

      if (url.pathname.endsWith('getRTMSDataSvcAptTradeDev')) {
        const dealYmd = url.searchParams.get('DEAL_YMD');
        if (partialFailure) {
          if (dealYmd === '202612') {
            return new Response(
              JSON.stringify({
                response: {
                  header: { resultCode: '000' },
                  body: { totalCount: 0, items: '' },
                },
              }),
              { status: 200 }
            );
          }
          return new Response('upstream error', { status: 500 });
        }

        if (dealYmd === '202611') {
          return new Response(
            JSON.stringify({
              response: {
                header: { resultCode: '000' },
                body: {
                  totalCount: 1,
                  items: {
                    item: [
                      {
                        aptSeq: '11500-700',
                        sggCd: 11500,
                        umdNm: '마곡동',
                        aptNm: '마곡엠밸리7단지',
                        jibun: '742',
                        bonbun: '0742',
                        bubun: '0000',
                        roadNm: '마곡중앙5로',
                        roadNmBonbun: '00022',
                        roadNmBubun: '00000',
                        buildYear: 2014,
                        dealYear: 2026,
                        dealMonth: 11,
                        dealDay: 18,
                        excluUseAr: 84.95,
                        floor: 11,
                        dealAmount: '158,000',
                        cdealType: ' ',
                        cdealDay: ' ',
                      },
                    ],
                  },
                },
              },
            }),
            { status: 200 }
          );
        }

        return new Response(
          JSON.stringify({
            response: {
              header: { resultCode: '000' },
              body: { totalCount: 0, items: '' },
            },
          }),
          { status: 200 }
        );
      }

      return new Response('not-found', { status: 404 });
    };

    const complete = await refreshApartmentData({
      districtCode: '11500',
      regionLabel: '서울 강서구 마곡나루역 주변',
      legalDongs: ['마곡동'],
      outputPath,
      includeSales: true,
      salesMonthCount: 12,
      serviceKey: 'test-key',
      fetchImpl: fakeFetch,
      now: new Date('2026-12-15T06:00:00Z'),
    });
    assert.equal(complete.ok, true);
    assert.equal(complete.salesMonthsFetched, 12);
    assert.equal(complete.salesMonthsFailed, 0);
    assert.equal(complete.complexesWithSales, 1);

    // 1개월만 정상 0건, 11개월 실패 → 기존 1건이 사라지지 않고 delayed로 보존되어야 함
    partialFailure = true;
    const partialRun = await refreshApartmentData({
      districtCode: '11500',
      regionLabel: '서울 강서구 마곡나루역 주변',
      legalDongs: ['마곡동'],
      outputPath,
      skipComplexRefresh: true,
      includeSales: true,
      salesMonthCount: 12,
      serviceKey: 'test-key',
      fetchImpl: fakeFetch,
      now: new Date('2026-12-16T06:00:00Z'),
    });
    assert.equal(partialRun.ok, true);
    assert.equal(partialRun.salesMonthsFetched, 1);
    assert.equal(partialRun.salesMonthsFailed, 11);
    assert.equal(partialRun.complexesWithSales, 1);

    const detail = await getApartmentDetail('kapt-A1001', {
      datasetPath: outputPath,
      allowSampleData: false,
    });
    assert.equal(detail?.complex.sales.status, 'delayed');
    assert.equal(detail?.complex.sales.records.length, 1);
    assert.equal(detail?.complex.sales.asOfDate, '2026-12-15');
    assert.equal(detail?.complex.sales.coverage?.state, 'partial');
    assert.equal(detail?.complex.sales.coverage?.failedMonths.length, 11);
    assert.equal(
      detail?.complex.sales.coverage?.lastCompleteAsOfDate,
      '2026-12-15'
    );
  });
});
