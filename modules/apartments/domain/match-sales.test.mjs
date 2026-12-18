import assert from 'node:assert/strict';
import test from 'node:test';

import { normalizeCollectedComplexes } from './normalize.ts';
import {
  attachSalesToComplexes,
  buildRecentContractMonths,
} from './match-sales.ts';

function createFixtureComplexes() {
  return normalizeCollectedComplexes({
    listItems: [
      {
        kaptCode: 'A10026879',
        kaptName: '마곡13단지 힐스테이트마스터 아파트',
        bjdCode: '1150010500',
        sidoName: '서울특별시',
        sigunguName: '강서구',
        legalDongName: '마곡동',
        riName: null,
      },
      {
        kaptCode: 'A15785507',
        kaptName: '마곡현대1차',
        bjdCode: '1150010900',
        sidoName: '서울특별시',
        sigunguName: '강서구',
        legalDongName: '방화동',
        riName: null,
      },
      {
        kaptCode: 'A15784601',
        kaptName: '마곡현대아파트',
        bjdCode: '1150010900',
        sidoName: '서울특별시',
        sigunguName: '강서구',
        legalDongName: '방화동',
        riName: null,
      },
      {
        kaptCode: 'A15722306',
        kaptName: '마곡서광',
        bjdCode: '1150010900',
        sidoName: '서울특별시',
        sigunguName: '강서구',
        legalDongName: '방화동',
        riName: null,
      },
      {
        kaptCode: 'A15722201',
        kaptName: '마곡서광2차아파트',
        bjdCode: '1150010900',
        sidoName: '서울특별시',
        sigunguName: '강서구',
        legalDongName: '방화동',
        riName: null,
      },
      {
        kaptCode: 'A15780401',
        kaptName: '가양강나루현대',
        bjdCode: '1150010400',
        sidoName: '서울특별시',
        sigunguName: '강서구',
        legalDongName: '가양동',
        riName: null,
      },
      {
        kaptCode: 'A10024367',
        kaptName: '가양동 강나루 2차현대아파트',
        bjdCode: '1150010400',
        sidoName: '서울특별시',
        sigunguName: '강서구',
        legalDongName: '가양동',
        riName: null,
      },
      {
        kaptCode: 'A10027452',
        kaptName: '마곡엠밸리10단지 아파트',
        bjdCode: '1150010500',
        sidoName: '서울특별시',
        sigunguName: '강서구',
        legalDongName: '마곡동',
        riName: null,
      },
      {
        kaptCode: 'A10027371',
        kaptName: '마곡엠밸리11단지',
        bjdCode: '1150010500',
        sidoName: '서울특별시',
        sigunguName: '강서구',
        legalDongName: '마곡동',
        riName: null,
      },
      {
        kaptCode: 'A15781002',
        kaptName: '가양9-1',
        bjdCode: '1150010400',
        sidoName: '서울특별시',
        sigunguName: '강서구',
        legalDongName: '가양동',
        riName: null,
      },
      {
        kaptCode: 'A15781003',
        kaptName: '가양9-2',
        bjdCode: '1150010400',
        sidoName: '서울특별시',
        sigunguName: '강서구',
        legalDongName: '가양동',
        riName: null,
      },
      {
        kaptCode: 'A15722314',
        kaptName: '방화2단지',
        bjdCode: '1150010900',
        sidoName: '서울특별시',
        sigunguName: '강서구',
        legalDongName: '방화동',
        riName: null,
      },
      {
        kaptCode: 'A15785711',
        kaptName: '방화2-2 그린',
        bjdCode: '1150010900',
        sidoName: '서울특별시',
        sigunguName: '강서구',
        legalDongName: '방화동',
        riName: null,
      },
      {
        kaptCode: 'A10019816',
        kaptName: '마곡이음스테이',
        bjdCode: '1150010500',
        sidoName: '서울특별시',
        sigunguName: '강서구',
        legalDongName: '마곡동',
        riName: null,
      },
    ],
    profilesByCode: new Map([
      [
        'A10026879',
        {
          kaptCode: 'A10026879',
          kaptName: '마곡13단지 힐스테이트마스터 아파트',
          bjdCode: '1150010500',
          jibunAddress: '서울특별시 강서구 마곡동 748',
          roadAddress: '서울특별시 강서구 마곡중앙1로 71',
          approvalDate: '2017-01-01',
          approvalYear: 2017,
          buildingsCount: 10,
          households: 1194,
          heatingType: '지역난방',
          saleType: '분양',
          hallType: '계단식',
          areaBuckets: { upTo60: 400, upTo85: 794, upTo135: 0, over135: 0 },
        },
      ],
      [
        'A15781002',
        {
          kaptCode: 'A15781002',
          kaptName: '가양9-1',
          bjdCode: '1150010400',
          jibunAddress: '서울특별시 강서구 가양동 1489 가양9-1',
          roadAddress: '서울특별시 강서구 허준로 224',
          approvalDate: '1992-11-01',
          approvalYear: 1992,
          buildingsCount: 5,
          households: 900,
          heatingType: '지역난방',
          saleType: '임대',
          hallType: '복도식',
          areaBuckets: { upTo60: 900, upTo85: 0, upTo135: 0, over135: 0 },
        },
      ],
    ]),
    facilitiesByCode: new Map(),
    asOfDate: '2026-12-15',
  });
}

function makeSale(overrides) {
  return {
    sourceRecordKey: `key-${Math.random()}`,
    aptSeq: '11500-1',
    districtCode: '11500',
    legalDongCode: '10500',
    legalDongName: '마곡동',
    aptName: '마곡13단지힐스테이트마스터',
    jibun: '748',
    bonbun: '0748',
    bubun: '0000',
    roadName: '마곡중앙1로',
    roadBuildingNumber: '71',
    buildYear: 2017,
    contractDate: '2026-11-15',
    exclusiveAreaM2: 84.95,
    floor: 7,
    priceWon: 1_480_000_000,
    status: 'active',
    cancelDate: null,
    dealingType: '중개거래',
    ...overrides,
  };
}

test('buildRecentContractMonths builds 12 KST YYYYMM values across year boundaries', () => {
  assert.deepEqual(
    buildRecentContractMonths(new Date('2026-12-15T06:00:00Z'), 12),
    [
      '202601',
      '202602',
      '202603',
      '202604',
      '202605',
      '202606',
      '202607',
      '202608',
      '202609',
      '202610',
      '202611',
      '202612',
    ]
  );

  assert.deepEqual(
    buildRecentContractMonths(new Date('2026-03-01T00:00:00Z'), 12),
    [
      '202504',
      '202505',
      '202506',
      '202507',
      '202508',
      '202509',
      '202510',
      '202511',
      '202512',
      '202601',
      '202602',
      '202603',
    ]
  );
});

test('attachSalesToComplexes matches by road address, jibun, and unique name while excluding cancelled trades', () => {
  const complexes = createFixtureComplexes();
  const sales = [
    // Tier 1: 도로명 + 건물번호 매칭 (이름 띄어쓰기/접미사 달라도 매칭)
    makeSale({
      sourceRecordKey: 's1',
      aptName: '마곡13단지힐스테이트마스터',
      roadName: '마곡중앙1로',
      roadBuildingNumber: '71',
      contractDate: '2026-10-10',
      exclusiveAreaM2: 59.98,
      priceWon: 1_210_000_000,
    }),
    // 동일 단지 활성 거래 (최신)
    makeSale({
      sourceRecordKey: 's2',
      aptName: '마곡13단지힐스테이트마스터',
      roadName: '마곡중앙1로',
      roadBuildingNumber: '71',
      contractDate: '2026-11-20',
      exclusiveAreaM2: 84.95,
      priceWon: 1_510_000_000,
    }),
    // 동일 단지 해제 거래 -> 제외 및 excludedCancelledCount 증가
    makeSale({
      sourceRecordKey: 's3',
      aptName: '마곡13단지힐스테이트마스터',
      roadName: '마곡중앙1로',
      roadBuildingNumber: '71',
      contractDate: '2026-11-25',
      exclusiveAreaM2: 84.95,
      priceWon: 1_600_000_000,
      status: 'cancelled',
      cancelDate: '26.11.28',
    }),
    // Tier 3: D2 주소 없는 단지 이름 매칭
    makeSale({
      sourceRecordKey: 's4',
      legalDongName: '방화동',
      aptName: '마곡현대',
      roadName: '방화대로45길',
      roadBuildingNumber: '12',
      jibun: '830',
      bonbun: '0830',
      bubun: '0000',
      buildYear: 1995,
      contractDate: '2026-11-11',
      exclusiveAreaM2: 84.9,
      priceWon: 780_000_000,
    }),
  ];

  const result = attachSalesToComplexes({
    complexes,
    sales,
    asOfDate: '2026-12-15',
    salesCollectionSucceeded: true,
  });

  const byId = new Map(result.complexes.map(item => [item.id, item]));
  const hill = byId.get('kapt-A10026879');
  assert.ok(hill);
  assert.equal(hill.sales.status, 'fresh');
  assert.equal(hill.sales.excludedCancelledCount, 1);
  assert.deepEqual(hill.sales.exclusiveAreasM2, [59.98, 84.95]);
  assert.equal(hill.sales.records.length, 2);
  assert.equal(hill.sales.records[0].contractDate, '2026-11-20');
  assert.equal(hill.sales.records[0].priceWon, 1_510_000_000);

  const hyundai = byId.get('kapt-A15784601');
  const hyundai1 = byId.get('kapt-A15785507');
  assert.ok(hyundai && hyundai1);
  assert.equal(hyundai.sales.status, 'fresh');
  assert.equal(hyundai.sales.records.length, 1);
  // 마곡현대 거래가 마곡현대1차로 오연결되지 않아야 함
  assert.equal(hyundai1.sales.status, 'empty');
  assert.deepEqual(hyundai1.sales.records, []);

  // 거래가 없는 단지는 0원이 아닌 empty 상태
  const eieum = byId.get('kapt-A10019816');
  assert.ok(eieum);
  assert.equal(eieum.sales.status, 'empty');
  assert.deepEqual(eieum.sales.records, []);
  assert.deepEqual(eieum.sales.exclusiveAreasM2, []);
});

test('attachSalesToComplexes prevents phase, complex-number, sub-number, dong, and buildYear mismatches', () => {
  const complexes = createFixtureComplexes();
  const sales = [
    // 방화동 마곡서광1차 거래 -> 마곡서광 또는 마곡서광2차에 잘못 붙으면 안 됨
    makeSale({
      sourceRecordKey: 'c1',
      legalDongName: '방화동',
      aptName: '마곡서광1차',
      roadName: null,
      roadBuildingNumber: null,
      jibun: null,
      bonbun: null,
      bubun: null,
    }),
    // 가양동 강나루현대1차 -> 가양강나루현대(차수 없음)에 붙지 않고, 가양동 강나루 2차에도 붙지 않아야 함
    makeSale({
      sourceRecordKey: 'c2',
      legalDongName: '가양동',
      aptName: '강나루현대3차',
      roadName: null,
      roadBuildingNumber: null,
      jibun: null,
      bonbun: null,
      bubun: null,
    }),
    // 마곡엠밸리1단지 -> 10단지/11단지에 붙으면 안 됨
    makeSale({
      sourceRecordKey: 'c3',
      legalDongName: '마곡동',
      aptName: '마곡엠밸리1단지',
      roadName: null,
      roadBuildingNumber: null,
      jibun: null,
      bonbun: null,
      bubun: null,
    }),
    // 가양9-2 거래 -> 가양9-1 도로명이나 이름으로 붙으면 안 됨
    makeSale({
      sourceRecordKey: 'c4',
      legalDongName: '가양동',
      aptName: '가양9-2',
      roadName: '허준로',
      roadBuildingNumber: '224',
      jibun: '1489',
      bonbun: '1489',
      bubun: '0000',
    }),
    // 방화2단지 거래 -> 방화2-2 그린에 붙으면 안 됨
    makeSale({
      sourceRecordKey: 'c5',
      legalDongName: '방화동',
      aptName: '방화2단지(삼익)',
      roadName: null,
      roadBuildingNumber: null,
      jibun: null,
      bonbun: null,
      bubun: null,
    }),
    // 도로명주소가 다른 법정동(공항동)의 동명 단지 -> 마곡13단지에 붙으면 안 됨
    makeSale({
      sourceRecordKey: 'c6',
      legalDongName: '공항동',
      aptName: '마곡13단지 힐스테이트마스터',
      roadName: '송정로',
      roadBuildingNumber: '67',
      jibun: '748',
      bonbun: '0748',
      bubun: '0000',
    }),
    // 준공연도 차이가 2년 초과(2017 vs 2024)인 경우 이름·도로명이 겹쳐도 오연결 차단
    makeSale({
      sourceRecordKey: 'c7',
      legalDongName: '마곡동',
      aptName: '마곡13단지 힐스테이트마스터',
      roadName: '마곡중앙1로',
      roadBuildingNumber: '71',
      buildYear: 2024,
    }),
    // 존재하지 않는 가양9-3 거래 -> 가양9-1, 가양9-2 모두에 붙으면 안 됨
    makeSale({
      sourceRecordKey: 'c8',
      legalDongName: '가양동',
      aptName: '가양9-3',
      roadName: null,
      roadBuildingNumber: null,
      jibun: null,
      bonbun: null,
      bubun: null,
    }),
  ];

  const result = attachSalesToComplexes({
    complexes,
    sales,
    asOfDate: '2026-12-15',
    salesCollectionSucceeded: true,
  });

  // c5(방화2단지(삼익)) -> 방화2단지, c4(가양9-2) -> 가양9-2만 매칭되고 오연결은 0건
  const byId = new Map(result.complexes.map(item => [item.id, item]));
  assert.equal(byId.get('kapt-A15722314')?.sales.records.length, 1);
  assert.equal(byId.get('kapt-A15785711')?.sales.records.length, 0);
  assert.equal(byId.get('kapt-A15781002')?.sales.records.length, 0);
  assert.equal(byId.get('kapt-A15781003')?.sales.records.length, 1);
  assert.equal(byId.get('kapt-A10027452')?.sales.records.length, 0);
  assert.equal(byId.get('kapt-A10027371')?.sales.records.length, 0);
  assert.equal(byId.get('kapt-A15722306')?.sales.records.length, 0);
  assert.equal(byId.get('kapt-A15722201')?.sales.records.length, 0);
  assert.equal(byId.get('kapt-A15780401')?.sales.records.length, 0);
  assert.equal(byId.get('kapt-A10024367')?.sales.records.length, 0);
  assert.equal(byId.get('kapt-A10026879')?.sales.records.length, 0);
});

test('attachSalesToComplexes matches unique road/jibun + buildYear complexes even when D3 omits danji/phase suffix', () => {
  const complexes = normalizeCollectedComplexes({
    listItems: [
      {
        kaptCode: 'A15780704',
        kaptName: '가양3단지(강변)',
        bjdCode: '1150010400',
        sidoName: '서울특별시',
        sigunguName: '강서구',
        legalDongName: '가양동',
        riName: null,
      },
    ],
    profilesByCode: new Map([
      [
        'A15780704',
        {
          kaptCode: 'A15780704',
          kaptName: '가양3단지(강변)',
          bjdCode: '1150010400',
          jibunAddress: '서울특별시 강서구 가양동 1475 가양3단지(강변)',
          roadAddress: '서울특별시 강서구 허준로 139',
          approvalDate: '1992-01-01',
          approvalYear: 1992,
          buildingsCount: 12,
          households: 1556,
          heatingType: '지역난방',
          saleType: '분양',
          hallType: '복도식',
          areaBuckets: { upTo60: 1556, upTo85: 0, upTo135: 0, over135: 0 },
        },
      ],
    ]),
    facilitiesByCode: new Map(),
    asOfDate: '2026-12-15',
  });

  const result = attachSalesToComplexes({
    complexes,
    sales: [
      makeSale({
        sourceRecordKey: 'gangbyeon-1',
        legalDongName: '가양동',
        aptName: '강변',
        roadName: '허준로',
        roadBuildingNumber: '139',
        jibun: '1475',
        bonbun: '1475',
        bubun: '0000',
        buildYear: 1992,
      }),
    ],
    asOfDate: '2026-12-15',
    salesCollectionSucceeded: true,
  });

  assert.equal(result.complexes[0].sales.status, 'fresh');
  assert.equal(result.complexes[0].sales.records.length, 1);
});

test('attachSalesToComplexes preserves prior complete baseline on partial month failure and marks partial when no baseline exists', () => {
  const complexes = createFixtureComplexes();
  const requestedMonths = [
    '202601',
    '202602',
    '202603',
    '202604',
    '202605',
    '202606',
    '202607',
    '202608',
    '202609',
    '202610',
    '202611',
    '202612',
  ];

  // 1) 직전 정상본이 없는 상태에서 1개월만 성공, 11개월 실패 → partial + 확인된 기간만 제공 (empty로 오인 금지)
  const partialWithoutBaseline = attachSalesToComplexes({
    complexes,
    sales: [
      makeSale({
        sourceRecordKey: 'p1',
        aptName: '마곡13단지힐스테이트마스터',
        roadName: '마곡중앙1로',
        roadBuildingNumber: '71',
        contractDate: '2026-12-02',
      }),
    ],
    asOfDate: '2026-12-15',
    requestedMonths,
    succeededMonths: ['202612'],
    failedMonths: requestedMonths.slice(0, 11),
  });

  const byIdNoBase = new Map(
    partialWithoutBaseline.complexes.map(item => [item.id, item])
  );
  assert.equal(byIdNoBase.get('kapt-A10026879')?.sales.status, 'partial');
  assert.equal(
    byIdNoBase.get('kapt-A10026879')?.sales.coverage?.state,
    'partial'
  );
  assert.equal(
    byIdNoBase.get('kapt-A10026879')?.sales.coverage?.lastCompleteAsOfDate,
    null
  );
  // 거래가 0건인 단지도 11개월이 실패했으므로 empty가 아니라 partial로 유지
  assert.equal(byIdNoBase.get('kapt-A10019816')?.sales.status, 'partial');

  // 2) 12개월 모두 성공 → complete 정상본 생성
  const completeRun = attachSalesToComplexes({
    complexes,
    sales: [
      makeSale({
        sourceRecordKey: 'c1',
        aptName: '마곡13단지힐스테이트마스터',
        roadName: '마곡중앙1로',
        roadBuildingNumber: '71',
        contractDate: '2026-11-20',
        priceWon: 1_510_000_000,
      }),
    ],
    asOfDate: '2026-12-14',
    requestedMonths,
    succeededMonths: requestedMonths,
    failedMonths: [],
  });
  const completeById = new Map(
    completeRun.complexes.map(item => [item.id, item])
  );
  assert.equal(completeById.get('kapt-A10026879')?.sales.status, 'fresh');
  assert.equal(
    completeById.get('kapt-A10026879')?.sales.coverage?.state,
    'complete'
  );
  assert.equal(
    completeById.get('kapt-A10026879')?.sales.coverage?.lastCompleteAsOfDate,
    '2026-12-14'
  );
  assert.equal(completeById.get('kapt-A10019816')?.sales.status, 'empty');

  // 3) 직전 정상본이 있는 상태에서 다음날 1개월만 성공(0건), 11개월 실패 → 직전 정상 거래와 기준일을 보존!
  const partialAfterBaseline = attachSalesToComplexes({
    complexes: completeRun.complexes,
    sales: [],
    asOfDate: '2026-12-15',
    requestedMonths,
    succeededMonths: ['202612'],
    failedMonths: requestedMonths.slice(0, 11),
  });
  const preservedById = new Map(
    partialAfterBaseline.complexes.map(item => [item.id, item])
  );
  const preservedHill = preservedById.get('kapt-A10026879');
  assert.equal(preservedHill?.sales.status, 'delayed');
  assert.equal(preservedHill?.sales.records.length, 1);
  assert.equal(preservedHill?.sales.records[0].priceWon, 1_510_000_000);
  assert.equal(preservedHill?.sales.asOfDate, '2026-12-14');
  assert.equal(preservedHill?.sales.coverage?.state, 'partial');
  assert.equal(
    preservedHill?.sales.coverage?.lastCompleteAsOfDate,
    '2026-12-14'
  );
  assert.deepEqual(
    preservedHill?.sales.coverage?.failedMonths,
    requestedMonths.slice(0, 11)
  );
});

test('attachSalesToComplexes preserves dealingType, aptDong, registrationDate, and landLeasehold on matched sales', () => {
  const complexes = createFixtureComplexes();
  const res = attachSalesToComplexes({
    complexes,
    sales: [
      makeSale({
        sourceRecordKey: 'extra-1',
        aptName: '마곡13단지힐스테이트마스터',
        roadName: '마곡중앙1로',
        roadBuildingNumber: '71',
        contractDate: '2026-11-20',
        priceWon: 1_510_000_000,
        dealingType: '직거래',
        aptDong: '1305동',
        registrationDate: '2026-12-02',
        landLeasehold: true,
      }),
      makeSale({
        sourceRecordKey: 'extra-2',
        aptName: '마곡13단지힐스테이트마스터',
        roadName: '마곡중앙1로',
        roadBuildingNumber: '71',
        contractDate: '2026-11-10',
        priceWon: 1_500_000_000,
        dealingType: '중개거래',
        aptDong: null,
        registrationDate: null,
        landLeasehold: false,
      }),
    ],
    asOfDate: '2026-12-14',
    salesCollectionSucceeded: true,
  });

  const matched = res.complexes.find(c => c.id === 'kapt-A10026879');
  assert.equal(matched?.sales.records.length, 2);
  assert.equal(matched?.sales.records[0].dealingType, '직거래');
  assert.equal(matched?.sales.records[0].aptDong, '1305동');
  assert.equal(matched?.sales.records[0].registrationDate, '2026-12-02');
  assert.equal(matched?.sales.records[0].landLeasehold, true);

  assert.equal(matched?.sales.records[1].dealingType, '중개거래');
  assert.equal('aptDong' in (matched?.sales.records[1] ?? {}), false);
  assert.equal('registrationDate' in (matched?.sales.records[1] ?? {}), false);
  assert.equal('landLeasehold' in (matched?.sales.records[1] ?? {}), false);
});

function createAddressedComplexes(items) {
  return normalizeCollectedComplexes({
    listItems: items.map(item => ({
      kaptCode: item.kaptCode,
      kaptName: item.name,
      bjdCode: '1150010900',
      sidoName: '서울특별시',
      sigunguName: '강서구',
      legalDongName: item.legalDong,
      riName: item.ri ?? null,
    })),
    profilesByCode: new Map(
      items.map(item => [
        item.kaptCode,
        {
          kaptCode: item.kaptCode,
          kaptName: item.name,
          bjdCode: '1150010900',
          jibunAddress: `서울특별시 강서구 ${item.legalDong} ${item.ri ? `${item.ri} ` : ''}${item.jibun} ${item.name}`,
          roadAddress: `서울특별시 강서구 ${item.road}`,
          approvalDate: null,
          approvalYear: item.approvalYear,
          buildingsCount: 1,
          households: 100,
          heatingType: '개별난방',
          saleType: '분양',
          hallType: '계단식',
          areaBuckets: { upTo60: 100, upTo85: 0, upTo135: 0, over135: 0 },
        },
      ])
    ),
    facilitiesByCode: new Map(),
    asOfDate: '2026-12-15',
  });
}

function matchedSaleIdsByName(complexes, sales) {
  const result = attachSalesToComplexes({
    complexes,
    sales,
    asOfDate: '2026-12-15',
    salesCollectionSucceeded: true,
  });
  return Object.fromEntries(
    result.complexes.map(item => [
      item.name,
      item.sales.records.map(record => record.id),
    ])
  );
}

const MAGOK_HYUNDAI = {
  kaptCode: 'A15784601',
  name: '마곡현대아파트',
  legalDong: '방화동',
  jibun: '863',
  road: '양천로 140',
  approvalYear: 1999,
};

const MAGOK_HYUNDAI_SALE = {
  sourceRecordKey: 'hyundai',
  legalDongName: '마곡동',
  aptName: '마곡현대아파트',
  jibun: '1171',
  bonbun: '1171',
  roadName: '양천로',
  roadBuildingNumber: '140',
  buildYear: 1999,
};

test('sale attaches by road address when the registered legal dong differs', () => {
  assert.deepEqual(
    matchedSaleIdsByName(createAddressedComplexes([MAGOK_HYUNDAI]), [
      makeSale(MAGOK_HYUNDAI_SALE),
    ]),
    { 마곡현대아파트: ['hyundai'] }
  );
});

test('sale from another legal dong stays unmatched when build year is unknown or the address is shared', () => {
  const sale = makeSale(MAGOK_HYUNDAI_SALE);

  assert.deepEqual(
    matchedSaleIdsByName(createAddressedComplexes([MAGOK_HYUNDAI]), [
      { ...sale, buildYear: null },
    ]),
    { 마곡현대아파트: [] }
  );
  assert.deepEqual(
    matchedSaleIdsByName(
      createAddressedComplexes([
        MAGOK_HYUNDAI,
        { ...MAGOK_HYUNDAI, kaptCode: 'A1', name: '양천로현대' },
      ]),
      [sale]
    ),
    { 마곡현대아파트: [], 양천로현대: [] }
  );
});

const DEUNGCHON = {
  legalDong: '등촌동',
  jibun: '687',
  road: '강서로68길 36',
  approvalYear: 1994,
};

const DEUNGCHON_SALE = {
  legalDongName: '등촌동',
  jibun: '687',
  bonbun: '0687',
  roadName: '강서로68길',
  roadBuildingNumber: '36',
  buildYear: 1994,
};

test('combined sale name attaches to every listed complex sharing its address', () => {
  assert.deepEqual(
    matchedSaleIdsByName(
      createAddressedComplexes([
        { ...DEUNGCHON, kaptCode: 'A1', name: '등촌주공1단지' },
        { ...DEUNGCHON, kaptCode: 'A2', name: '등촌주공2단지' },
        { ...DEUNGCHON, kaptCode: 'A3', name: '등촌주공3단지' },
      ]),
      [
        makeSale({
          ...DEUNGCHON_SALE,
          sourceRecordKey: 'combined',
          aptName: '등촌1,2단지주공아파트',
        }),
        makeSale({
          ...DEUNGCHON_SALE,
          sourceRecordKey: 'second-only',
          aptName: '등촌2단지주공아파트',
          contractDate: '2026-10-01',
        }),
      ]
    ),
    {
      등촌주공1단지: ['combined'],
      등촌주공2단지: ['combined', 'second-only'],
      등촌주공3단지: [],
    }
  );
});

test('sale naming a builder attaches to the only complex with that builder at a shared address', () => {
  assert.deepEqual(
    matchedSaleIdsByName(
      createAddressedComplexes([
        { ...DEUNGCHON, kaptCode: 'A1', name: '야탑장미마을동부' },
        { ...DEUNGCHON, kaptCode: 'A2', name: '야탑장미마을코오롱' },
      ]),
      [
        makeSale({
          ...DEUNGCHON_SALE,
          sourceRecordKey: 'dongbu',
          aptName: '장미마을(동부)',
        }),
        makeSale({
          ...DEUNGCHON_SALE,
          sourceRecordKey: 'kolon',
          aptName: '장미마을(코오롱)1',
          contractDate: '2026-10-01',
        }),
      ]
    ),
    { 야탑장미마을동부: ['dongbu'], 야탑장미마을코오롱: ['kolon'] }
  );
});

test('sale attaches to the complex whose jibun matches when several share its road address', () => {
  assert.deepEqual(
    matchedSaleIdsByName(
      createAddressedComplexes([
        { ...DEUNGCHON, kaptCode: 'A1', name: '산본주공충무1', jibun: '872' },
        { ...DEUNGCHON, kaptCode: 'A2', name: '산본충무2차', jibun: '873-2' },
      ]),
      [
        makeSale({
          ...DEUNGCHON_SALE,
          sourceRecordKey: 'first',
          aptName: '충무주공(872)',
          jibun: '872',
          bonbun: '0872',
        }),
      ]
    ),
    { 산본주공충무1: ['first'], 산본충무2차: [] }
  );
});

test('sale naming a numbered builder attaches to that numbered complex at a shared address', () => {
  assert.deepEqual(
    matchedSaleIdsByName(
      createAddressedComplexes([
        { ...DEUNGCHON, kaptCode: 'A1', name: '덕유마을주공2단지' },
        { ...DEUNGCHON, kaptCode: 'A2', name: '중동덕유마을주공4단지' },
        { ...DEUNGCHON, kaptCode: 'A3', name: '중동덕유1(공단)' },
      ]),
      [
        makeSale({
          ...DEUNGCHON_SALE,
          sourceRecordKey: 'fourth',
          aptName: '덕유마을(주공4)',
        }),
      ]
    ),
    {
      덕유마을주공2단지: [],
      중동덕유마을주공4단지: ['fourth'],
      '중동덕유1(공단)': [],
    }
  );
});

test('sale naming a builder shared by several complexes at one address stays unattached', () => {
  assert.deepEqual(
    matchedSaleIdsByName(
      createAddressedComplexes([
        { ...DEUNGCHON, kaptCode: 'A1', name: '수내양지마을한양1단지' },
        { ...DEUNGCHON, kaptCode: 'A2', name: '수내양지마을한양2단지' },
      ]),
      [
        makeSale({
          ...DEUNGCHON_SALE,
          sourceRecordKey: 'hanyang',
          aptName: '양지마을(5단지)(한양501-514)',
        }),
      ]
    ),
    { 수내양지마을한양1단지: [], 수내양지마을한양2단지: [] }
  );
});

test('single-complex sale attaches to a combined complex name only at the same address', () => {
  const complexes = createAddressedComplexes([
    { ...DEUNGCHON, kaptCode: 'A1', name: '벽산블루밍1단지,2단지' },
  ]);

  assert.deepEqual(
    matchedSaleIdsByName(complexes, [
      makeSale({
        ...DEUNGCHON_SALE,
        sourceRecordKey: 'first',
        aptName: '벽산블루밍1단지',
      }),
      makeSale({
        ...DEUNGCHON_SALE,
        sourceRecordKey: 'third',
        aptName: '벽산블루밍3단지',
      }),
      makeSale({
        ...DEUNGCHON_SALE,
        sourceRecordKey: 'other-address',
        aptName: '벽산블루밍2단지',
        jibun: '1023',
        bonbun: '1023',
        roadBuildingNumber: '51',
      }),
    ]),
    { '벽산블루밍1단지,2단지': ['first'] }
  );
});

const MASONG = {
  kaptCode: 'A10023145',
  name: '김포마송디에트르퍼스티지아파트',
  legalDong: '통진읍',
  ri: '마송리',
  jibun: '568',
  road: '율마로450번길 17',
  approvalYear: 2023,
};

const DOSA = {
  kaptCode: 'A41577002',
  name: '백석마을신일해피트리',
  legalDong: '통진읍',
  ri: '도사리',
  jibun: '972',
  road: '김포대로 1991',
  approvalYear: 2004,
};

const MASONG_SALE = {
  legalDongName: '통진읍 마송리',
  aptName: '마송디에트르퍼스티지',
  jibun: '568',
  bonbun: '0568',
  bubun: '0000',
  roadName: '율마로450번길',
  roadBuildingNumber: '17',
  buildYear: 2023,
};

test('eup sale naming its ri attaches to the complex in that eup by road address', () => {
  assert.deepEqual(
    matchedSaleIdsByName(createAddressedComplexes([MASONG, DOSA]), [
      makeSale({ ...MASONG_SALE, sourceRecordKey: 'road' }),
    ]),
    { 김포마송디에트르퍼스티지아파트: ['road'], 백석마을신일해피트리: [] }
  );
});

test('eup sale without road address attaches by jibun only within the same ri', () => {
  const noRoad = { roadName: null, roadBuildingNumber: null };
  assert.deepEqual(
    matchedSaleIdsByName(
      createAddressedComplexes([MASONG, { ...DOSA, jibun: '568' }]),
      [
        makeSale({ ...MASONG_SALE, ...noRoad, sourceRecordKey: 'masong' }),
        makeSale({
          ...MASONG_SALE,
          ...noRoad,
          sourceRecordKey: 'other-ri',
          legalDongName: '통진읍 가현리',
          aptName: '가현마을',
        }),
      ]
    ),
    { 김포마송디에트르퍼스티지아파트: ['masong'], 백석마을신일해피트리: [] }
  );
});

test('eup sale without address attaches by unique name within the same eup', () => {
  assert.deepEqual(
    matchedSaleIdsByName(createAddressedComplexes([MASONG, DOSA]), [
      makeSale({
        ...MASONG_SALE,
        sourceRecordKey: 'name',
        aptName: '백석마을신일해피트리',
        legalDongName: '통진읍 도사리',
        jibun: null,
        bonbun: null,
        bubun: null,
        roadName: null,
        roadBuildingNumber: null,
        buildYear: 2004,
      }),
    ]),
    { 김포마송디에트르퍼스티지아파트: [], 백석마을신일해피트리: ['name'] }
  );
});
