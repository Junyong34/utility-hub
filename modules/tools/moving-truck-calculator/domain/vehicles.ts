import type { SourceRef, VehicleCombination, VehicleSpec } from './types.ts';

/** 규격을 바꿔도 유지하는 등급별 ID다. */
export const TRUCK_1T = 'box-truck-1t';
export const TRUCK_2_5T = 'box-truck-2-5t';
const TRUCK_5T = 'box-truck-5t';

const CHECKED_ON = '2026-12-24';

/** 문틀이 내경에서 차지하는 폭·높이. 국내 탑차의 후문 치수를 찾지 못해 쓰는 가정이다. */
const DOOR_FRAME_MM = { width: 130, height: 100 };

const DOOR_SOURCE: SourceRef = {
  kind: 'operational',
  title: 'Repackify 트레일러 규격 안내',
  url: 'https://www.repackify.com/resources/freight/dimensions',
  checkedOn: CHECKED_ON,
  note: '문 크기 가정. 미국 트레일러의 문틀이 폭 4~6인치, 높이 3~5인치를 차지한다는 설명을 안쪽 크기에 적용했다.',
};

const HYUNDAI_PORTER: SourceRef = {
  kind: 'manufacturer',
  title: '현대 포터Ⅱ 내장탑차 제원',
  url: 'https://www.hyundai.com/kr/ko/vehicles/porter2-special/20my/specifications.html',
  checkedOn: CHECKED_ON,
};

const KIA_BONGO: SourceRef = {
  kind: 'manufacturer',
  title: '기아 봉고Ⅲ 내장탑차 제원',
  url: 'https://www.kia.com/kr/vehicles/bongo3-frozen/specification/bongo3-built',
  checkedOn: CHECKED_ON,
};

const HYUNDAI_MIGHTY: SourceRef = {
  kind: 'manufacturer',
  title: '현대 마이티 카탈로그',
  url: 'https://www.hyundai.com/ccontents/carmng/CP00000003/mighty-2026-05-catalog.pdf',
  checkedOn: CHECKED_ON,
};

const FIRST_CLASS = carrier(
  '퍼스트클래스 차량제원',
  'http://efirstclass.co.kr/logistics/road_freight_data'
);
const HANKOOK = carrier(
  '한국화물 화물차량규격',
  'https://www.18008880.co.kr/bbs/content.php?co_id=csize'
);
const GONGYOUNG = carrier(
  '전국화물공영 적재함규격표',
  'http://010-8950-5500.com/bbs/content.php?co_id=page402'
);
const EASY = carrier(
  '이지전국화물 차량사이즈',
  'http://www.1533-9241.com/page/page54'
);
const SENDY = carrier(
  '센디 탑차·윙바디 적재함 크기',
  'https://sendy.ai/blog/%ED%83%91%EC%B0%A8-%EC%9C%99%EB%B0%94%EB%94%94-%EC%A0%81%EC%9E%AC%ED%95%A8-%ED%81%AC%EA%B8%B0'
);
const LETSGO = carrier(
  '전국레츠고화물 5톤 탑차 안내',
  'https://www.1833-7624.com/carinfo/482'
);
const USED_5T = carrier(
  '중고 이사용 5톤 탑차 판매 글',
  'https://m.blog.naver.com/truck4848/222941178765'
);

/**
 * 이사업체의 실제 차량을 확인하기 전까지 쓰는 평균값이다.
 * 안쪽 크기는 출처별 값을 평균 내고 10mm 단위로 내렸다. 계산표는
 * `docs/specs/tools/moving-truck-data-sources.md`에 있다.
 * 실제 차량으로 바꿀 때는 `averageTruck` 대신 `VehicleSpec`을 직접 적는다.
 * `isAverage`가 없으면 화면의 평균값 안내도 사라진다.
 */
export const VEHICLES: VehicleSpec[] = [
  averageTruck({
    id: TRUCK_1T,
    label: '1톤 탑차',
    classRank: 1,
    innerMm: { length: 2790, width: 1610, height: 1640 },
    payloadGrams: 1_000_000,
    sources: [
      HYUNDAI_PORTER,
      KIA_BONGO,
      HANKOOK,
      SENDY,
      GONGYOUNG,
      EASY,
      FIRST_CLASS,
    ],
  }),
  averageTruck({
    id: TRUCK_2_5T,
    label: '2.5톤 탑차',
    classRank: 2.5,
    innerMm: { length: 4300, width: 1850, height: 2000 },
    payloadGrams: 2_400_000,
    sources: [HYUNDAI_MIGHTY, HANKOOK, GONGYOUNG, EASY, FIRST_CLASS],
  }),
  averageTruck({
    id: TRUCK_5T,
    label: '5톤 탑차',
    classRank: 5,
    innerMm: { length: 6200, width: 2240, height: 2270 },
    payloadGrams: 5_000_000,
    sources: [HANKOOK, SENDY, GONGYOUNG, EASY, FIRST_CLASS, LETSGO, USED_5T],
  }),
];

function carrier(title: string, url: string): SourceRef {
  return { kind: 'operational', title, url, checkedOn: CHECKED_ON };
}

function averageTruck(
  spec: Omit<VehicleSpec, 'doorMm' | 'isAverage' | 'note'>
): VehicleSpec {
  return {
    ...spec,
    doorMm: {
      width: spec.innerMm.width - DOOR_FRAME_MM.width,
      height: spec.innerMm.height - DOOR_FRAME_MM.height,
    },
    isAverage: true,
    note: '안쪽 크기는 아래 자료의 평균값이고, 문 크기는 국내 자료가 없어 가정한 값이에요.',
    sources: [...spec.sources, DOOR_SOURCE],
  };
}

export const MAX_VEHICLES = 10;

export const VEHICLE_COMBINATIONS: VehicleCombination[] = [
  { id: '1t', label: '1톤', vehicleIds: [TRUCK_1T] },
  { id: '1t-x2', label: '1톤 2대', vehicleIds: [TRUCK_1T, TRUCK_1T] },
  { id: '2-5t', label: '2.5톤', vehicleIds: [TRUCK_2_5T] },
  {
    id: '2-5t-1t',
    label: '2.5톤+1톤',
    vehicleIds: [TRUCK_2_5T, TRUCK_1T],
  },
  { id: '5t', label: '5톤', vehicleIds: [TRUCK_5T] },
  { id: '5t-1t', label: '5톤+1톤', vehicleIds: [TRUCK_5T, TRUCK_1T] },
  { id: '5t-2-5t', label: '5톤+2.5톤', vehicleIds: [TRUCK_5T, TRUCK_2_5T] },
  { id: '5t-x2', label: '5톤 2대', vehicleIds: [TRUCK_5T, TRUCK_5T] },
];
