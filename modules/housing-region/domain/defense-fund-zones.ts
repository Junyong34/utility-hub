import type { DefenseFundZone, DefenseFundZoneSplit } from './contract.ts';

/**
 * 시·도 기본 구역과 다른 시·군·구.
 *
 * 출처(2026-12-11 확인):
 * - 주택임대차보호법 시행령 제10조제1항(시행 2026-07-01)
 *   https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=287183
 * - 수도권정비계획법 시행령 별표 1(시행 2026-12-03)
 *   https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=292133
 * - 전남광주통합특별시 설치를 위한 특별법 제11조제10항: 자치구에는 광역시,
 *   시·군에는 도에 적용되는 법령을 적용한다.
 *   https://www.law.go.kr/lsInfoP.do?lsiSeq=291147
 */
const ZONE_EXCEPTIONS: readonly (readonly [
  zone: DefenseFundZone,
  codes: readonly string[],
])[] = [
  [
    'overconcentration',
    [
      // 경기도의 과밀억제권역
      '41111', // 수원시 장안구
      '41113', // 수원시 권선구
      '41115', // 수원시 팔달구
      '41117', // 수원시 영통구
      '41131', // 성남시 수정구
      '41133', // 성남시 중원구
      '41135', // 성남시 분당구
      '41150', // 의정부시
      '41171', // 안양시 만안구
      '41173', // 안양시 동안구
      '41192', // 부천시 원미구
      '41194', // 부천시 소사구
      '41196', // 부천시 오정구
      '41210', // 광명시
      '41281', // 고양시 덕양구
      '41285', // 고양시 일산동구
      '41287', // 고양시 일산서구
      '41290', // 과천시
      '41310', // 구리시
      '41360', // 남양주시(일부)
      '41390', // 시흥시(일부)
      '41410', // 군포시
      '41430', // 의왕시
      '41450', // 하남시
      // 시행령이 과밀억제권역과 함께 묶은 시
      '41461', // 용인시 처인구
      '41463', // 용인시 기흥구
      '41465', // 용인시 수지구
      '41570', // 김포시
      '41591', // 화성시 만세구
      '41593', // 화성시 효행구
      '41595', // 화성시 병점구
      '41597', // 화성시 동탄구
    ],
  ],
  [
    'metro',
    [
      // 시행령이 광역시와 함께 묶은 시
      '41220', // 평택시
      '41271', // 안산시 상록구
      '41273', // 안산시 단원구
      '41480', // 파주시
      '41500', // 이천시
      '41610', // 광주시
      // 인천에서 과밀억제권역 밖인 구
      '28155', // 영종구(법정동 전부가 인천경제자유구역 영종지구의 위치로 고시됨)
      '28290', // 검단구(일부 제외)
      // 전남광주통합특별시의 자치구(옛 광주광역시)
      '12210', // 동구
      '12240', // 서구
      '12270', // 남구
      '12300', // 북구
      '12330', // 광산구
    ],
  ],
  [
    'other',
    [
      // 광역시의 군
      '26710', // 부산 기장군
      '27710', // 대구 달성군
      '27720', // 대구 군위군
      '28710', // 인천 강화군
      '28720', // 인천 옹진군
      '31710', // 울산 울주군
    ],
  ],
];

const zoneExceptionByCode: ReadonlyMap<string, DefenseFundZone> = new Map(
  ZONE_EXCEPTIONS.flatMap(([zone, codes]) =>
    codes.map(code => [code, zone] as const)
  )
);

/**
 * 수도권정비계획법 시행령 별표 1이 동·지구 단위로 갈라 시·군·구만으로 정할 수 없는 곳.
 * 기본 구역은 대출 실수령액을 부풀리지 않도록 공제액이 큰 쪽이다.
 * 검단구만 예외로, 법정동 10개 중 8개가 과밀억제권역에서 빠져 metro를 기본으로 둔다.
 */
const zoneSplitByCode: ReadonlyMap<string, DefenseFundZoneSplit> = new Map([
  [
    '28185',
    { zone: 'metro', areas: '송도 등 인천경제자유구역(해제된 지역 포함)' },
  ],
  ['28200', { zone: 'metro', areas: '남동 국가산업단지' }],
  [
    '28275',
    { zone: 'metro', areas: '청라 등 인천경제자유구역(해제된 지역 포함)' },
  ],
  ['28290', { zone: 'overconcentration', areas: '백석동·시천동' }],
  [
    '41360',
    {
      zone: 'other',
      areas:
        '별내동·와부읍·진접읍·화도읍·진건읍·오남읍·퇴계원읍·별내면·수동면·조안면',
    },
  ],
  ['41390', { zone: 'other', areas: '반월특수지역(해제된 지역 포함)' }],
]);

export function findDefenseFundZoneException(
  code: string
): DefenseFundZone | undefined {
  return zoneExceptionByCode.get(code);
}

export function findDefenseFundZoneSplit(
  code: string
): DefenseFundZoneSplit | null {
  return zoneSplitByCode.get(code) ?? null;
}
