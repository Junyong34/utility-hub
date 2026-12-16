import assert from 'node:assert/strict';
import test from 'node:test';

import {
  PUBLIC_DATA_CATALOG,
  getCommonCharges,
  getComplexFacilities,
  getComplexProfile,
  getRepairReserveCharge,
  getUsageCharges,
  listApartmentSales,
  listComplexes,
} from '../../../server.ts';

test('PUBLIC_DATA_CATALOG registers D1, D2-profile, D2-facilities, D3, D4, D5, D6, J1 and J2 without storing secret keys', () => {
  const ids = PUBLIC_DATA_CATALOG.map(entry => entry.id);
  assert.deepEqual(ids, [
    'D1',
    'D2-profile',
    'D2-facilities',
    'D3',
    'D4',
    'D5',
    'D6',
    'J1',
    'J2',
  ]);

  for (const entry of PUBLIC_DATA_CATALOG) {
    assert.ok(entry.functionName.length > 0);
    assert.ok(entry.specUrl.startsWith('https://'));
    assert.equal(
      entry.authEnvKey,
      { J1: 'JUSO_SEARCH_KEY', J2: 'JUSO_COORD_KEY' }[entry.id] ??
        'DATA_GO_KR_SERVICE_KEY'
    );
  }
});

test('listComplexes reads every page until totalCount and deduplicates by kaptCode', async () => {
  const calls = [];
  const fakeFetch = async input => {
    const url = new URL(String(input));
    calls.push({
      serviceKey: url.searchParams.get('serviceKey'),
      pageNo: url.searchParams.get('pageNo'),
    });

    const pageNo = url.searchParams.get('pageNo');
    if (pageNo === '1') {
      return new Response(
        JSON.stringify({
          response: {
            header: { resultCode: '00', resultMsg: 'NORMAL SERVICE.' },
            body: {
              totalCount: 3,
              items: [
                {
                  kaptCode: 'A1001',
                  kaptName: '마곡엠밸리7단지',
                  bjdCode: '1150010500',
                  as1: '서울특별시',
                  as2: '강서구',
                  as3: '마곡동',
                  as4: null,
                },
                {
                  kaptCode: 'A1002',
                  kaptName: '마곡엠밸리15단지',
                  bjdCode: '1150010500',
                  as1: '서울특별시',
                  as2: '강서구',
                  as3: '마곡동',
                  as4: '',
                },
              ],
            },
          },
        }),
        { status: 200 }
      );
    }

    return new Response(
      JSON.stringify({
        response: {
          header: { resultCode: '00', resultMsg: 'NORMAL SERVICE.' },
          body: {
            totalCount: 3,
            items: [
              // 중복 응답 포함 검증
              {
                kaptCode: 'A1002',
                kaptName: '마곡엠밸리15단지',
                bjdCode: '1150010500',
                as1: '서울특별시',
                as2: '강서구',
                as3: '마곡동',
                as4: null,
              },
              {
                kaptCode: 'A1003',
                kaptName: '방화그린아파트',
                bjdCode: '1150010900',
                as1: '서울특별시',
                as2: '강서구',
                as3: '방화동',
                as4: null,
              },
            ],
          },
        },
      }),
      { status: 200 }
    );
  };

  const result = await listComplexes(
    { sigunguCode: '11500', numOfRows: 2 },
    { serviceKey: 'raw%2Bkey', fetchImpl: fakeFetch }
  );

  assert.equal(result.ok, true);
  assert.equal(calls.length, 2);
  // 이미 URL 인코딩된 키는 이중 인코딩하지 않고 디코딩 후 1회만 인코딩해야 함
  assert.equal(calls[0].serviceKey, 'raw+key');
  assert.equal(result.requestCount, 2);
  assert.deepEqual(
    result.data.map(item => item.kaptCode),
    ['A1001', 'A1002', 'A1003']
  );
  assert.equal(result.data[0].riName, null);
  assert.equal(result.data[1].riName, null);
});

test('listComplexes fails instead of returning partial results when page 2 errors out', async () => {
  const fakeFetch = async input => {
    const url = new URL(String(input));
    if (url.searchParams.get('pageNo') === '1') {
      return new Response(
        JSON.stringify({
          response: {
            header: { resultCode: '00', resultMsg: 'NORMAL SERVICE.' },
            body: {
              totalCount: 4,
              items: [
                {
                  kaptCode: 'A1001',
                  kaptName: '테스트1',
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

    return new Response(
      '<OpenAPI_ServiceResponse><cmmMsgHeader><errMsg>SERVICE_ACCESS_DENIED_ERROR</errMsg><returnReasonCode>20</returnReasonCode></cmmMsgHeader></OpenAPI_ServiceResponse>',
      { status: 403 }
    );
  };

  const result = await listComplexes(
    { sigunguCode: '11500', numOfRows: 1 },
    { serviceKey: 'secret-key', fetchImpl: fakeFetch }
  );

  assert.equal(result.ok, false);
  assert.equal(result.reason, 'auth');
});

test('listComplexes distinguishes valid empty result (0건) from invalid-response', async () => {
  const emptyRes = await listComplexes(
    { sigunguCode: '11500' },
    {
      serviceKey: 'key',
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            response: {
              header: { resultCode: '00', resultMsg: 'NORMAL SERVICE.' },
              body: { totalCount: 0, items: [] },
            },
          }),
          { status: 200 }
        ),
    }
  );
  assert.equal(emptyRes.ok, true);
  assert.deepEqual(emptyRes.data, []);

  const brokenRes = await listComplexes(
    { sigunguCode: '11500' },
    {
      serviceKey: 'key',
      fetchImpl: async () => new Response('not-json', { status: 200 }),
    }
  );
  assert.equal(brokenRes.ok, false);
  assert.equal(brokenRes.reason, 'invalid-response');
});

test('getComplexProfile & getComplexFacilities distinguish empty string, missing field, and numeric zero', async () => {
  const profileRes = await getComplexProfile(
    { kaptCode: 'A10019816' },
    {
      serviceKey: 'key',
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            response: {
              header: { resultCode: '00', resultMsg: 'NORMAL SERVICE.' },
              body: {
                item: {
                  kaptCode: 'A10019816',
                  kaptName: '마곡이음스테이',
                  kaptAddr: '서울특별시 강서구 마곡동 727-1325',
                  doroJuso: '서울특별시 강서구 마곡동로8길 33',
                  bjdCode: '1150010500',
                  codeHeatNm: '지역난방',
                  kaptDongCnt: '1',
                  kaptdaCnt: 201,
                  kaptUsedate: '20261028',
                  codeSaleNm: '임대',
                  codeHallNm: '복도식',
                  kaptUrl: '   ',
                  kaptMparea85: 0,
                },
              },
            },
          }),
          { status: 200 }
        ),
    }
  );

  assert.equal(profileRes.ok, true);
  assert.equal(profileRes.data.approvalDate, '2026-10-28');
  assert.equal(profileRes.data.buildingsCount, 1);
  assert.equal(profileRes.data.households, 201);
  assert.equal(profileRes.data.areaBuckets.upTo60, null);
  assert.equal(profileRes.data.areaBuckets.upTo85, 0);

  const facilitiesRes = await getComplexFacilities(
    { kaptCode: 'A10019816' },
    {
      serviceKey: 'key',
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            response: {
              header: { resultCode: '00', resultMsg: 'NORMAL SERVICE.' },
              body: {
                item: {
                  kaptCode: 'A10019816',
                  kaptdPcnt: '0',
                  kaptdPcntu: '96',
                  subwayLine: '9호선, 공항철도',
                  subwayStation: '마곡나루역',
                  kaptdWtimesub: '5분이내',
                  kaptdWtimebus: '',
                  convenientFacility: '대형마트(홈플러스)',
                  educationFacility: '초등학교(공진초)',
                  welfareFacility: null,
                },
              },
            },
          }),
          { status: 200 }
        ),
    }
  );

  assert.equal(facilitiesRes.ok, true);
  assert.equal(facilitiesRes.data.parkingGround, 0);
  assert.equal(facilitiesRes.data.parkingUnderground, 96);
  assert.equal(facilitiesRes.data.subwayStation, '마곡나루역');
  assert.equal(facilitiesRes.data.busWalkTime, null);
  assert.equal(facilitiesRes.data.convenientFacility, '대형마트(홈플러스)');
  assert.equal(facilitiesRes.data.educationFacility, '초등학교(공진초)');
});

test('listApartmentSales reads all pages with resultCode 000, normalizes won amounts/areas/road numbers, classifies cancelled rows, and preserves identical same-day trades', async () => {
  const calls = [];
  const fakeFetch = async input => {
    const url = new URL(String(input));
    calls.push({
      lawdCd: url.searchParams.get('LAWD_CD'),
      dealYmd: url.searchParams.get('DEAL_YMD'),
      pageNo: url.searchParams.get('pageNo'),
      type: url.searchParams.get('_type'),
    });

    const pageNo = url.searchParams.get('pageNo');
    if (pageNo === '1') {
      return new Response(
        JSON.stringify({
          response: {
            header: { resultCode: '000', resultMsg: 'OK' },
            body: {
              totalCount: 4,
              items: {
                item: [
                  {
                    aptSeq: '11500-6753',
                    sggCd: 11500,
                    umdCd: 10400,
                    umdNm: '가양동',
                    aptNm: '강서한강자이',
                    jibun: 1500,
                    bonbun: '1500',
                    bubun: '0000',
                    roadNm: '양천로55길',
                    roadNmBonbun: '00055',
                    roadNmBubun: '00000',
                    buildYear: 2013,
                    dealYear: 2026,
                    dealMonth: 11,
                    dealDay: 19,
                    excluUseAr: 59.9382,
                    floor: 19,
                    dealAmount: '145,500',
                    cdealType: ' ',
                    cdealDay: ' ',
                    dealingGbn: '중개거래',
                    aptDong: '102동',
                    rgstDate: '26.12.01',
                    landLeaseholdGbn: 'N',
                  },
                  {
                    aptSeq: '11500-193',
                    sggCd: 11500,
                    umdCd: 10900,
                    umdNm: '방화동',
                    aptNm: '방화그린',
                    jibun: '839-1',
                    bonbun: '0839',
                    bubun: '0001',
                    roadNm: '방화대로48길',
                    roadNmBonbun: '00123',
                    roadNmBubun: '00009',
                    buildYear: 1993,
                    dealYear: 2026,
                    dealMonth: 11,
                    dealDay: 23,
                    excluUseAr: 33.6,
                    floor: 4,
                    dealAmount: '50,500',
                    cdealType: 'O',
                    cdealDay: '26.11.25',
                    dealingGbn: '직거래',
                    aptDong: ' ',
                    rgstDate: '',
                    landLeaseholdGbn: 'Y',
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
          header: { resultCode: '000', resultMsg: 'OK' },
          body: {
            totalCount: 4,
            items: {
              item: [
                {
                  aptSeq: '11500-7777',
                  sggCd: 11500,
                  umdCd: 10500,
                  umdNm: '마곡동',
                  aptNm: '마곡엠밸리7단지',
                  jibun: '742',
                  bonbun: '0742',
                  bubun: '0000',
                  roadNm: '마곡중앙5로',
                  roadNmBonbun: '00040',
                  roadNmBubun: '00000',
                  buildYear: 2014,
                  dealYear: 2026,
                  dealMonth: 11,
                  dealDay: 5,
                  excluUseAr: 84.98,
                  floor: 10,
                  dealAmount: '150,000',
                  cdealType: ' ',
                  cdealDay: ' ',
                  dealingGbn: '중개거래',
                },
                // 같은 날·같은 면적·같은 층·같은 가격의 별도 거래가 합쳐지지 않아야 함
                {
                  aptSeq: '11500-7777',
                  sggCd: 11500,
                  umdCd: 10500,
                  umdNm: '마곡동',
                  aptNm: '마곡엠밸리7단지',
                  jibun: '742',
                  bonbun: '0742',
                  bubun: '0000',
                  roadNm: '마곡중앙5로',
                  roadNmBonbun: '00040',
                  roadNmBubun: '00000',
                  buildYear: 2014,
                  dealYear: 2026,
                  dealMonth: 11,
                  dealDay: 5,
                  excluUseAr: 84.98,
                  floor: 10,
                  dealAmount: '150,000',
                  cdealType: ' ',
                  cdealDay: ' ',
                  dealingGbn: '중개거래',
                },
              ],
            },
          },
        },
      }),
      { status: 200 }
    );
  };

  const result = await listApartmentSales(
    { districtCode: '11500', contractMonth: '202611', numOfRows: 2 },
    { serviceKey: 'test-key', fetchImpl: fakeFetch }
  );

  assert.equal(result.ok, true);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].lawdCd, '11500');
  assert.equal(calls[0].dealYmd, '202611');
  assert.equal(calls[0].type, 'json');
  assert.equal(result.data.length, 4);

  const [first, second, third, fourth] = result.data;
  assert.equal(first.priceWon, 1_455_000_000);
  assert.equal(first.exclusiveAreaM2, 59.94);
  assert.equal(first.contractDate, '2026-11-19');
  assert.equal(first.roadBuildingNumber, '55');
  assert.equal(first.jibun, '1500');
  assert.equal(first.status, 'active');
  assert.equal(first.cancelDate, null);
  assert.equal(first.dealingType, '중개거래');
  assert.equal(first.aptDong, '102동');
  assert.equal(first.registrationDate, '2026-12-01');
  assert.equal(first.landLeasehold, false);

  assert.equal(second.priceWon, 505_000_000);
  assert.equal(second.roadBuildingNumber, '123-9');
  assert.equal(second.status, 'cancelled');
  assert.equal(second.cancelDate, '26.11.25');
  assert.equal(second.dealingType, '직거래');
  assert.equal(second.aptDong, null);
  assert.equal(second.registrationDate, null);
  assert.equal(second.landLeasehold, true);

  assert.equal(third.roadBuildingNumber, '40');
  assert.equal(fourth.roadBuildingNumber, '40');
  assert.notEqual(third.sourceRecordKey, fourth.sourceRecordKey);
});

test('listApartmentSales fails on missing page or incomplete totalCount instead of returning partial rows', async () => {
  const failedPage2 = await listApartmentSales(
    { districtCode: '11500', contractMonth: '202611', numOfRows: 1 },
    {
      serviceKey: 'key',
      fetchImpl: async input => {
        const url = new URL(String(input));
        if (url.searchParams.get('pageNo') === '1') {
          return new Response(
            JSON.stringify({
              response: {
                header: { resultCode: '000' },
                body: {
                  totalCount: 2,
                  items: {
                    item: {
                      sggCd: 11500,
                      umdNm: '마곡동',
                      aptNm: '마곡엠밸리7단지',
                      dealYear: 2026,
                      dealMonth: 11,
                      dealDay: 1,
                      excluUseAr: 84.9,
                      floor: 5,
                      dealAmount: '120,000',
                    },
                  },
                },
              },
            }),
            { status: 200 }
          );
        }
        return new Response(
          '<OpenAPI_ServiceResponse><cmmMsgHeader><errMsg>SERVICE_ACCESS_DENIED_ERROR</errMsg></cmmMsgHeader></OpenAPI_ServiceResponse>',
          { status: 403 }
        );
      },
    }
  );
  assert.equal(failedPage2.ok, false);
  assert.equal(failedPage2.reason, 'auth');

  const truncatedItems = await listApartmentSales(
    { districtCode: '11500', contractMonth: '202611', numOfRows: 10 },
    {
      serviceKey: 'key',
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            response: {
              header: { resultCode: '000' },
              body: {
                totalCount: 2,
                items: {
                  item: [
                    {
                      sggCd: 11500,
                      umdNm: '마곡동',
                      aptNm: '마곡엠밸리7단지',
                      dealYear: 2026,
                      dealMonth: 11,
                      dealDay: 1,
                      excluUseAr: 84.9,
                      floor: 5,
                      dealAmount: '120,000',
                    },
                  ],
                },
              },
            },
          }),
          { status: 200 }
        ),
    }
  );
  assert.equal(truncatedItems.ok, false);
  assert.equal(truncatedItems.reason, 'invalid-response');
});

test('listApartmentSales distinguishes empty month (0건) from invalid fields or district mismatch', async () => {
  const emptyRes = await listApartmentSales(
    { districtCode: '11500', contractMonth: '202611' },
    {
      serviceKey: 'key',
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            response: {
              header: { resultCode: '000' },
              body: { totalCount: 0, items: '' },
            },
          }),
          { status: 200 }
        ),
    }
  );
  assert.equal(emptyRes.ok, true);
  assert.deepEqual(emptyRes.data, []);

  const wrongDistrictRes = await listApartmentSales(
    { districtCode: '11500', contractMonth: '202611' },
    {
      serviceKey: 'key',
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            response: {
              header: { resultCode: '000' },
              body: {
                totalCount: 1,
                items: {
                  item: {
                    sggCd: 11680,
                    umdNm: '대치동',
                    aptNm: '은마',
                    dealYear: 2026,
                    dealMonth: 11,
                    dealDay: 1,
                    excluUseAr: 84.4,
                    floor: 3,
                    dealAmount: '250,000',
                  },
                },
              },
            },
          }),
          { status: 200 }
        ),
    }
  );
  assert.equal(wrongDistrictRes.ok, false);
  assert.equal(wrongDistrictRes.reason, 'invalid-response');

  const badAmountRes = await listApartmentSales(
    { districtCode: '11500', contractMonth: '202611' },
    {
      serviceKey: 'key',
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            response: {
              header: { resultCode: '000' },
              body: {
                totalCount: 1,
                items: {
                  item: {
                    sggCd: 11500,
                    umdNm: '마곡동',
                    aptNm: '마곡엠밸리7단지',
                    dealYear: 2026,
                    dealMonth: 11,
                    dealDay: 1,
                    excluUseAr: 84.4,
                    floor: 3,
                    dealAmount: '0',
                  },
                },
              },
            },
          }),
          { status: 200 }
        ),
    }
  );
  assert.equal(badAmountRes.ok, false);
  assert.equal(badAmountRes.reason, 'invalid-response');
});

test('getCommonCharges (D4) sums V3 common items and records missing items when partial failure occurs', async () => {
  const okItems = {
    getHsmpLaborCostInfoV3: { pay: 31000000, bonus: 0, pension: 2000000 },
    getHsmpOfcrkCostInfoV3: { officeSupply: 800000, bookSupply: 200000 },
    getHsmpTaxdueInfoV3: { electCost: 0, telCost: 210000 },
    getHsmpCleaningCostInfoV3: { cleanCost: 38000000 },
    getHsmpGuardCostInfoV3: { guardCost: 35000000 },
    getHsmpDisinfectionCostInfoV3: { disinfCost: 700000 },
    getHsmpElevatorMntncCostInfoV3: { elevCost: 4900000 },
    getHsmpRepairsCostInfoV3: { lrefCost1: 16000000 },
    getHsmpFacilityMntncCostInfoV3: { lrefCost2: 3100000 },
    getHsmpConsignManageFeeInfoV3: { manageCost: 880000 },
  };

  const partialFetch = async input => {
    const url = new URL(String(input));
    const op = url.pathname.split('/').pop();
    if (op === 'getHsmpTaxdueInfoV3') {
      return new Response('server error', { status: 500 });
    }
    const item = okItems[op];
    return new Response(
      JSON.stringify({
        response: {
          header: { resultCode: '00' },
          body: { item: { kaptCode: 'A10026879', ...item } },
        },
      }),
      { status: 200 }
    );
  };

  const result = await getCommonCharges(
    { kaptCode: 'A10026879', billingMonth: '202610' },
    { serviceKey: 'key', fetchImpl: partialFetch }
  );

  assert.equal(result.ok, true);
  assert.equal(result.data.items.length, 9);
  assert.deepEqual(result.data.missingItemLabels, ['제세공과금']);
  assert.equal(
    result.data.totalWon,
    33000000 +
      1000000 +
      38000000 +
      35000000 +
      700000 +
      4900000 +
      16000000 +
      3100000 +
      880000
  );

  const authFail = await getCommonCharges(
    { kaptCode: 'A10026879', billingMonth: '202610' },
    {
      serviceKey: 'key',
      fetchImpl: async () =>
        new Response(
          '<OpenAPI_ServiceResponse><cmmMsgHeader><errMsg>SERVICE_ACCESS_DENIED_ERROR</errMsg></cmmMsgHeader></OpenAPI_ServiceResponse>',
          { status: 403 }
        ),
    }
  );
  assert.equal(authFail.ok, false);
  assert.equal(authFail.reason, 'auth');
});

test('getUsageCharges (D5) sums common and private amounts and preserves numeric zero', async () => {
  const itemsByOp = {
    getHsmpHeatCostInfoV3: { heatC: '5587740', heatP: '2631600' },
    getHsmpHotWaterCostInfoV3: { waterHotC: '0', waterHotP: '25672500' },
    getHsmpGasRentalFeeInfoV3: { gasC: '0', gasP: '0' },
    getHsmpElectricityCostInfoV3: { electC: '7675962', electP: '65220350' },
    getHsmpWaterCostInfoV3: { waterCoolC: '831550', waterCoolP: '22285920' },
  };

  const result = await getUsageCharges(
    { kaptCode: 'A10026879', billingMonth: '202610' },
    {
      serviceKey: 'key',
      fetchImpl: async input => {
        const op = new URL(String(input)).pathname.split('/').pop();
        return new Response(
          JSON.stringify({
            response: {
              header: { resultCode: '00' },
              body: { item: { kaptCode: 'A10026879', ...itemsByOp[op] } },
            },
          }),
          { status: 200 }
        );
      },
    }
  );

  assert.equal(result.ok, true);
  assert.equal(result.data.items.length, 5);
  assert.deepEqual(result.data.missingItemLabels, []);
  const gas = result.data.items.find(item => item.itemKey === 'gas');
  assert.equal(gas?.totalWon, 0);
  assert.equal(result.data.totalWon, 129_905_622);
});

test('getRepairReserveCharge (D6) parses sLevy monthly levy only and ignores sUse', async () => {
  const result = await getRepairReserveCharge(
    { kaptCode: 'A10026879', billingMonth: '202610' },
    {
      serviceKey: 'key',
      fetchImpl: async input => {
        const url = new URL(String(input));
        assert.ok(url.pathname.endsWith('getHsmpMonthFeeInfoV3'));
        assert.equal(url.searchParams.get('searchDate'), '202610');
        return new Response(
          JSON.stringify({
            response: {
              header: { resultCode: '00' },
              body: {
                item: {
                  kaptCode: 'A10026879',
                  sLevy: 24794450,
                  sUse: 45925000,
                },
              },
            },
          }),
          { status: 200 }
        );
      },
    }
  );

  assert.equal(result.ok, true);
  assert.equal(result.data.monthlyLevyWon, 24_794_450);
});
