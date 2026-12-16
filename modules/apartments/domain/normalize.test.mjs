import assert from 'node:assert/strict';
import test from 'node:test';

import {
  normalizeCollectedComplexes,
  sanitizePublicLabel,
} from './normalize.ts';

test('normalizeCollectedComplexes generates stable kapt IDs, tracks address changes, disambiguates same names, and sets A03/A05/A06 placeholders honestly', () => {
  const listItems = [
    {
      kaptCode: 'A1001',
      kaptName: '마곡센트럴파크 1차',
      bjdCode: '1150010500',
      sidoName: '서울특별시',
      sigunguName: '강서구',
      legalDongName: '마곡동',
      riName: null,
    },
    {
      kaptCode: 'A1002',
      kaptName: '마곡센트럴파크',
      bjdCode: '1150010900',
      sidoName: '서울특별시',
      sigunguName: '강서구',
      legalDongName: '방화동',
      riName: null,
    },
    {
      kaptCode: 'A1003',
      kaptName: '마곡센트럴파크',
      bjdCode: '1150010400',
      sidoName: '서울특별시',
      sigunguName: '강서구',
      legalDongName: '가양동',
      riName: null,
    },
  ];

  const profilesByCode = new Map([
    [
      'A1001',
      {
        kaptCode: 'A1001',
        kaptName: '마곡센트럴파크 1차',
        bjdCode: '1150010500',
        jibunAddress: '서울특별시 강서구 마곡동 742',
        roadAddress: '서울특별시 강서구 마곡중앙로 100',
        approvalDate: '2016-05-10',
        approvalYear: 2016,
        buildingsCount: 8,
        households: 720,
        heatingType: '지역난방',
        saleType: '분양',
        hallType: '계단식',
        areaBuckets: { upTo60: 200, upTo85: 520, upTo135: 0, over135: 0 },
      },
    ],
    [
      'A1002',
      {
        kaptCode: 'A1002',
        kaptName: '마곡센트럴파크',
        bjdCode: '1150010900',
        jibunAddress: '서울특별시 강서구 방화동 811',
        roadAddress: '서울특별시 강서구 금낭화로 50',
        approvalDate: '2014-03-01',
        approvalYear: 2014,
        buildingsCount: 4,
        households: 310,
        heatingType: '개별난방',
        saleType: '분양',
        hallType: '계단식',
        areaBuckets: { upTo60: 110, upTo85: 200, upTo135: 0, over135: 0 },
      },
    ],
  ]);

  const facilitiesByCode = new Map([
    [
      'A1001',
      {
        kaptCode: 'A1001',
        parkingGround: 0,
        parkingUnderground: 950,
        busWalkTime: '5분이내',
        subwayLine: '9호선, 공항철도',
        subwayStation: '마곡나루역',
        subwayWalkTime: '5분이내',
        convenientFacility: '대형마트(트레이더스)',
        educationFacility: '초등학교(공진초)',
        welfareFacility: '어린이집',
      },
    ],
  ]);

  const existingByCode = new Map([
    [
      'A1001',
      {
        kaptCode: 'A1001',
        id: 'kapt-A1001',
        roadAddress: '서울특별시 강서구 마곡옛길 10',
        jibunAddress: '서울특별시 강서구 마곡동 742',
        previousAddresses: [],
      },
    ],
  ]);

  const normalized = normalizeCollectedComplexes({
    listItems,
    profilesByCode,
    facilitiesByCode,
    existingByCode,
    asOfDate: '2026-12-15',
  });

  assert.equal(normalized.length, 3);
  const byId = new Map(normalized.map(item => [item.id, item]));
  const c1 = byId.get('kapt-A1001');
  const c2 = byId.get('kapt-A1002');
  const c3 = byId.get('kapt-A1003');
  assert.ok(c1 && c2 && c3);

  assert.equal(c1.isSampleData, false);
  assert.equal(c1.coordinates, null);
  assert.equal(c1.coordinateStatus, 'missing');
  assert.equal(c1.sales.status, 'empty');
  assert.equal(c1.managementFee.status, 'missing');
  assert.deepEqual(c1.previousAddresses, ['서울특별시 강서구 마곡옛길 10']);
  assert.ok(
    c1.facilities.items.some(
      item => item.category === 'school' && item.note?.includes('배정 학군')
    )
  );

  // 동명 단지 구분(A1002 방화동 vs A1003 가양동)
  assert.ok(c2.disambiguationNote?.includes('방화동'));
  assert.ok(c3.disambiguationNote?.includes('가양동'));
  // D2가 누락된 A1003도 D1 기본 정보만으로 누락 없이 유지
  assert.equal(c3.roadAddress, '서울특별시 강서구 가양동');
});

test('sanitizePublicLabel removes internal work and source IDs while preserving user-facing wording', () => {
  assert.equal(
    sanitizePublicLabel('가상 예시 데이터 (A01 검증용)'),
    '가상 예시 데이터'
  );
  assert.equal(
    sanitizePublicLabel('지도 영역 (A04 네이버 지도 SDK 연동 예정)'),
    '지도 영역'
  );
  assert.equal(
    sanitizePublicLabel('국토교통부 K-apt 공동주택 관리비 (D4·D5·D6)'),
    '국토교통부 K-apt 공동주택 관리비'
  );
  assert.equal(
    sanitizePublicLabel('개별사용료 (D5 · 난방·전기·수도 등)'),
    '개별사용료 (난방·전기·수도 등)'
  );
  assert.equal(
    sanitizePublicLabel('국토교통부 아파트 매매 실거래가 상세 자료 (D3)'),
    '국토교통부 아파트 매매 실거래가 상세 자료'
  );
  assert.equal(
    sanitizePublicLabel('공용관리비·개별사용료(A06 연동 전)'),
    '공용관리비·개별사용료(자료 없음)'
  );
});

test('normalizeCollectedComplexes leaves households unknown when the source reports zero', () => {
  const [complex] = normalizeCollectedComplexes({
    listItems: [
      {
        kaptCode: 'A2001',
        kaptName: '나이아가라아파트',
        bjdCode: '1147010300',
        sidoName: '서울특별시',
        sigunguName: '양천구',
        legalDongName: '신월동',
        riName: null,
      },
    ],
    profilesByCode: new Map([
      [
        'A2001',
        {
          kaptCode: 'A2001',
          kaptName: '나이아가라아파트',
          bjdCode: '1147010300',
          jibunAddress: '서울특별시 양천구 신월동 1',
          roadAddress: '서울특별시 양천구 신월로 1',
          approvalDate: '1999-01-01',
          approvalYear: 1999,
          buildingsCount: 1,
          households: 0,
          heatingType: null,
          saleType: null,
          hallType: null,
          areaBuckets: { upTo60: 0, upTo85: 0, upTo135: 0, over135: 0 },
        },
      ],
    ]),
    facilitiesByCode: new Map(),
    asOfDate: '2026-12-16',
  });

  assert.equal(complex.households, undefined);
  assert.equal(complex.approvalYear, 1999);
});
