import assert from 'node:assert/strict';
import test from 'node:test';

import {
  computeCoordinateBounds,
  filterActiveSales,
  formatAreaWithPyeong,
  matchesApartmentQuery,
  normalizeSearchText,
} from './search.ts';

test('normalizeSearchText ignores spaces and case when matching Korean complex names and addresses', () => {
  assert.equal(normalizeSearchText(' 센트럴 파크 '), '센트럴파크');

  const sample = {
    name: '송도 센트럴파크',
    phaseLabel: '1차',
    sidoName: '인천광역시',
    districtName: '연수구',
    legalDong: '송도동',
    roadAddress: '인천광역시 연수구 컨벤시아대로 160',
    jibunAddress: '인천광역시 연수구 송도동 23-4',
  };

  assert.equal(matchesApartmentQuery(sample, '센트럴파크'), true);
  assert.equal(matchesApartmentQuery(sample, '센트럴 파크'), true);
  assert.equal(matchesApartmentQuery(sample, '송도동'), true);
  assert.equal(matchesApartmentQuery(sample, '컨벤시아대로 160'), true);
  assert.equal(matchesApartmentQuery(sample, '23-4'), true);
  assert.equal(matchesApartmentQuery(sample, '1차'), true);
  assert.equal(matchesApartmentQuery(sample, '강남구'), false);
});

test('matchesApartmentQuery supports Hangul choseong, spaced choseong, and mixed Hangul/digit queries via es-hangul', () => {
  const magokComplex = {
    name: '마곡엠밸리10단지 아파트',
    phaseLabel: '10단지',
    sidoName: '서울특별시',
    districtName: '강서구',
    legalDong: '마곡동',
    roadAddress: '서울특별시 강서구 마곡중앙1로 71',
    jibunAddress: '서울특별시 강서구 마곡동 742-1',
  };

  const songdoComplex = {
    name: '송도 센트럴파크',
    phaseLabel: '1차',
    sidoName: '인천광역시',
    districtName: '연수구',
    legalDong: '송도동',
    roadAddress: '인천광역시 연수구 컨벤시아대로 160',
    jibunAddress: '인천광역시 연수구 송도동 23-4',
  };

  const banghwaComplex = {
    name: '방화5단지',
    phaseLabel: '5단지',
    sidoName: '서울특별시',
    districtName: '강서구',
    legalDong: '방화동',
    roadAddress: '서울특별시 강서구 금낭화로 128',
    jibunAddress: '서울특별시 강서구 방화동 850',
  };

  // 순수 자음(초성) 및 공백 포함 초성 검색
  assert.equal(matchesApartmentQuery(magokComplex, 'ㅁㄱㅇㅂㄹ'), true);
  assert.equal(matchesApartmentQuery(magokComplex, 'ㅁㄱ ㅇㅂㄹ'), true);
  assert.equal(matchesApartmentQuery(songdoComplex, 'ㅅㅌㄹㅍㅋ'), true);
  assert.equal(matchesApartmentQuery(songdoComplex, 'ㅅㄷ ㅅㅌㄹ'), true);
  assert.equal(matchesApartmentQuery(banghwaComplex, 'ㅂㅎㄷ'), true);

  // 자음 + 숫자 혼합 검색
  assert.equal(matchesApartmentQuery(magokComplex, 'ㅁㄱㅇㅂㄹ10'), true);
  assert.equal(matchesApartmentQuery(banghwaComplex, 'ㅂㅎ5'), true);

  // 완성형 한글 + 자음 혼합(IME 입력 중 상태)
  assert.equal(matchesApartmentQuery(magokComplex, '마곡ㅇㅂㄹ'), true);
  assert.equal(matchesApartmentQuery(magokComplex, '마곡ㅇ'), true);
  assert.equal(matchesApartmentQuery(banghwaComplex, '방화ㄷ'), true);

  // 비일치 오탐 방지
  assert.equal(matchesApartmentQuery(magokComplex, 'ㄱㄴㄱ'), false);
  assert.equal(matchesApartmentQuery(magokComplex, '마곡ㄱ'), false);
  assert.equal(matchesApartmentQuery(magokComplex, 'ㅂㅎㄷ'), false);

  // 완성형 음절만 있는 쿼리는 초성 동일만으로 매칭하지 않음
  assert.equal(
    matchesApartmentQuery(
      {
        ...banghwaComplex,
        name: '고양단지',
        legalDong: '고양동',
        roadAddress: '경기도 고양시',
        jibunAddress: '경기도 고양시',
      },
      '가양'
    ),
    false
  );
});

test('filterActiveSales removes cancelled transactions and counts them', () => {
  const result = filterActiveSales([
    {
      id: 's1',
      contractDate: '2026-11-10',
      exclusiveAreaM2: 84.9,
      floor: 12,
      priceWon: 600_000_000,
      status: 'active',
    },
    {
      id: 's2',
      contractDate: '2026-11-05',
      exclusiveAreaM2: 84.9,
      floor: 8,
      priceWon: 650_000_000,
      status: 'cancelled',
    },
  ]);

  assert.equal(result.activeRecords.length, 1);
  assert.equal(result.activeRecords[0].id, 's1');
  assert.equal(result.excludedCancelledCount, 1);
});

test('computeCoordinateBounds omits complexes with missing coordinates and projects valid markers into bounds', () => {
  const result = computeCoordinateBounds([
    {
      id: 'a',
      name: '단지 A',
      coordinates: { lat: 37.38, lng: 126.64, sourceLabel: '공공' },
    },
    {
      id: 'b',
      name: '단지 B',
      coordinates: null,
    },
    {
      id: 'c',
      name: '단지 C',
      coordinates: { lat: 37.4, lng: 126.66, sourceLabel: '공공' },
    },
  ]);

  assert.equal(result.hasMarkers, true);
  assert.deepEqual(
    result.projectedMarkers.map(marker => marker.id),
    ['a', 'c']
  );
  for (const marker of result.projectedMarkers) {
    assert.ok(marker.xPct >= 10 && marker.xPct <= 90);
    assert.ok(marker.yPct >= 10 && marker.yPct <= 90);
  }
});

test('formatAreaWithPyeong formats 84㎡ to 약 25.4평', () => {
  assert.equal(formatAreaWithPyeong(84), '전용 84㎡ (약 25.4평)');
});
