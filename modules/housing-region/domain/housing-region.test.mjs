import assert from 'node:assert/strict';
import test from 'node:test';

import {
  getHousingRegionLabel,
  listRegionOptions,
  resolveHousingRegion,
} from '../public.ts';

// 기대값 출처: 국토교통부공고 제2026-882호·제2026-883호(2026-07-01),
// 주택임대차보호법 시행령 제10조, 수도권정비계획법 시행령 별표 1.

const AS_OF = '2026-12-11';

test('시군구 코드로 상위 지역을 포함한 행정구역 이름을 확인한다', () => {
  assert.equal(getHousingRegionLabel('11500'), '서울특별시 강서구');
  assert.equal(getHousingRegionLabel('41465'), '경기도 용인시 수지구');
  assert.equal(getHousingRegionLabel('41'), null);
  assert.equal(getHousingRegionLabel('99999'), null);
});

function findDistrict(code) {
  return listRegionOptions()
    .flatMap(sido => sido.districts)
    .find(district => district.code === code);
}

const REPRESENTATIVE_REGIONS = [
  ['서울 강남구', '11680', true, true, 'seoul'],
  ['2026년 7월에 지정된 화성 동탄구', '41597', true, true, 'overconcentration'],
  ['2026년 7월에 지정된 구리시', '41310', true, true, 'overconcentration'],
  [
    '과밀억제권역이지만 비규제인 의정부시',
    '41150',
    true,
    false,
    'overconcentration',
  ],
  ['규제지역이 아닌 용인 처인구', '41461', true, false, 'overconcentration'],
  ['시행령이 광역시와 묶은 안산 단원구', '41273', true, false, 'metro'],
  ['수도권이지만 그 밖의 지역인 양평군', '41830', true, false, 'other'],
  [
    '과밀억제권역에 남은 인천 부평구',
    '28237',
    true,
    false,
    'overconcentration',
  ],
  ['과밀억제권역에서 빠진 인천 영종구', '28155', true, false, 'metro'],
  ['광역시 구역에서 빠지는 인천 강화군', '28710', true, false, 'other'],
  ['지방 광역시인 부산 해운대구', '26350', false, false, 'metro'],
  ['광역시의 군인 부산 기장군', '26710', false, false, 'other'],
  [
    '수도권은 아니지만 과밀억제권역과 묶인 세종',
    '36110',
    false,
    false,
    'overconcentration',
  ],
  [
    '광역시 규정이 이어지는 옛 광주광역시 자치구',
    '12210',
    false,
    false,
    'metro',
  ],
  [
    '도 규정이 이어지는 전남광주통합특별시 목포시',
    '12110',
    false,
    false,
    'other',
  ],
];

for (const [
  name,
  code,
  isCapitalArea,
  regulated,
  defenseFundZone,
] of REPRESENTATIVE_REGIONS) {
  test(`${name}의 수도권·규제·방공제 구역을 따로 판정한다`, () => {
    assert.deepEqual(resolveHousingRegion(code), {
      isCapitalArea,
      isRegulated: regulated,
      isTaxAdjusted: regulated,
      defenseFundZone,
      asOf: AS_OF,
    });
  });
}

test('같은 시에서도 지정된 구만 규제지역으로 판정한다', () => {
  const suwon = listRegionOptions()
    .flatMap(sido => sido.districts)
    .filter(district => district.name.startsWith('수원시'));

  assert.deepEqual(
    suwon.map(({ name, code }) => [
      name,
      resolveHousingRegion(code).isRegulated,
    ]),
    [
      ['수원시 장안구', true],
      ['수원시 권선구', false],
      ['수원시 팔달구', true],
      ['수원시 영통구', true],
    ]
  );
});

for (const [name, code] of [
  ['없는 코드', '99999'],
  ['빈 값', ''],
  ['객체 기본 속성 이름', 'constructor'],
  ['구를 고르지 않은 수원시', '41110'],
  ['시·도만 고른 경기도', '41000'],
  ['2026년 7월에 폐지된 인천 서구', '28260'],
]) {
  test(`비규제로 추정하지 않고 null을 돌려준다: ${name}`, () => {
    assert.equal(resolveHousingRegion(code), null);
  });
}

test('모든 선택지는 판정할 수 있고 코드가 겹치지 않는다', () => {
  const sidos = listRegionOptions();
  const codes = sidos.flatMap(sido => sido.districts.map(({ code }) => code));

  assert.ok(sidos.every(sido => sido.districts.length > 0));
  assert.equal(new Set(sidos.map(({ code }) => code)).size, sidos.length);
  assert.equal(new Set(codes).size, codes.length);
  assert.deepEqual(
    codes.filter(code => resolveHousingRegion(code) === null),
    []
  );
});

test('규제지역은 서울 25개 구와 경기 15곳이다', () => {
  const regulatedCounts = Object.fromEntries(
    listRegionOptions()
      .map(sido => [
        sido.name,
        sido.districts.filter(
          ({ code }) => resolveHousingRegion(code).isRegulated
        ).length,
      ])
      .filter(([, count]) => count > 0)
  );

  assert.deepEqual(regulatedCounts, { 서울특별시: 25, 경기도: 15 });
});

test('방공제 구역이 갈리는 시·군·구는 다른 구역과 해당 지역을 알려준다', () => {
  assert.equal(
    resolveHousingRegion('41390').defenseFundZone,
    'overconcentration'
  );
  assert.deepEqual(findDistrict('41390').defenseFundZoneSplit, {
    zone: 'other',
    areas: '반월특수지역(해제된 지역 포함)',
  });
  assert.equal(findDistrict('41150').defenseFundZoneSplit, null);
});

test('갈리는 구역은 항상 기본 판정과 다른 구역이다', () => {
  const split = listRegionOptions()
    .flatMap(sido => sido.districts)
    .filter(district => district.defenseFundZoneSplit !== null);

  assert.ok(split.length > 0);
  assert.ok(
    split.every(
      ({ code, defenseFundZoneSplit }) =>
        defenseFundZoneSplit.zone !== resolveHousingRegion(code).defenseFundZone
    )
  );
});
