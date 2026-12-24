import type {
  ItemDefinition,
  ItemSize,
  ItemVariant,
  Orientation,
  SpaceId,
} from './types.ts';

const CHECKED_ON = '2026-12-24';

/** 눕혀도 된다는 근거를 찾은 규격이 없어 모두 세운 자세만 허용한다. */
const UPRIGHT: Orientation[] = ['wdh', 'dwh'];

/**
 * 제조사 제품 페이지에서 확인한 모델 하나의 본체 외경이다.
 * 포장 여유와 포장 포함 중량은 확인하지 못해 비운다.
 */
function modelExample(example: {
  id: string;
  label: string;
  model: string;
  size: ItemSize;
  url: string;
  note?: string;
}): ItemVariant {
  return {
    id: example.id,
    label: `${example.label} (예시: ${example.model})`,
    size: example.size,
    sizeBasis: 'body',
    paddingMm: null,
    weightGrams: null,
    topLoad: { kind: 'unspecified' },
    orientations: [...UPRIGHT],
    parts: null,
    sources: [
      {
        kind: 'manufacturer',
        title: `${example.model} 제품 페이지`,
        url: example.url,
        checkedOn: CHECKED_ON,
        ...(example.note ? { note: example.note } : {}),
      },
    ],
  };
}

function item(
  id: string,
  name: string,
  spaceId: SpaceId,
  variants: ItemVariant[] = []
): ItemDefinition {
  return { id, name, spaceId, requiresSpecialist: false, variants };
}

function specialistItem(
  id: string,
  name: string,
  spaceId: SpaceId
): ItemDefinition {
  return { id, name, spaceId, requiresSpecialist: true, variants: [] };
}

/** 규격이 없는 품목은 직접 입력으로 연다. */
export const ITEMS: ItemDefinition[] = [
  // 거실
  item('sofa', '소파', 'living', [
    modelExample({
      id: 'sofa-3-seat',
      label: '3인용',
      model: 'IKEA KIVIK 3인용 소파',
      size: { widthMm: 2280, depthMm: 950, heightMm: 830 },
      url: 'https://www.ikea.com/kr/ko/p/kivik-3-seat-sofa-gunnared-blue-s69484873/',
    }),
  ]),
  item('tv', 'TV', 'living', [
    modelExample({
      id: 'tv-65',
      label: '65형, 스탠드 제외',
      model: 'LG OLED65B6HNA',
      size: { widthMm: 1449, depthMm: 46, heightMm: 832 },
      url: 'https://www.lge.co.kr/product/tvs/oled65b6hna-stand',
      note: '깊이 45.9mm를 46mm로 올렸다. 포장 외경은 확인하지 못했다.',
    }),
  ]),
  item('tv-stand', '거실장', 'living', [
    modelExample({
      id: 'tv-stand-180',
      label: '폭 180cm',
      model: 'IKEA BESTÅ TV장식장',
      size: { widthMm: 1800, depthMm: 420, heightMm: 380 },
      url: 'https://www.ikea.com/kr/ko/p/besta-tv-bench-with-doors-white-selsviken-high-gloss-white-s09299251/',
    }),
  ]),
  item('coffee-table', '소파 테이블', 'living'),
  item('massage-chair', '안마의자', 'living'),
  item('air-purifier', '공기청정기', 'living'),
  item('standing-air-conditioner', '스탠드 에어컨', 'living'),
  // 안방
  item('bed-frame', '침대 프레임', 'main-bedroom', [
    modelExample({
      id: 'bed-frame-queen',
      label: '퀸, 조립 상태',
      model: 'IKEA MALM 높은침대프레임 150x200',
      size: { widthMm: 1660, depthMm: 2090, heightMm: 1000 },
      url: 'https://www.ikea.com/kr/ko/p/malm-bed-frame-high-white-s89005264/',
      note: '조립한 상태의 외경이다. 분해 부품 규격은 확인하지 못했다.',
    }),
  ]),
  item('mattress', '매트리스', 'main-bedroom', [
    modelExample({
      id: 'mattress-queen',
      label: '퀸 150×200cm',
      model: 'IKEA VESTERÖY',
      size: { widthMm: 1500, depthMm: 2000, heightMm: 200 },
      url: 'https://www.ikea.com/kr/ko/p/vesteroey-pocket-sprung-mattress-firm-light-blue-20450643/',
    }),
  ]),
  item('wardrobe', '장롱', 'main-bedroom', [
    modelExample({
      id: 'wardrobe-3-door',
      label: '3도어',
      model: 'IKEA BRIMNES 옷장',
      size: { widthMm: 1170, depthMm: 500, heightMm: 1900 },
      url: 'https://www.ikea.com/kr/ko/p/brimnes-wardrobe-with-3-doors-white-10407928/',
    }),
  ]),
  item('drawer-chest', '서랍장', 'main-bedroom', [
    modelExample({
      id: 'drawer-chest-6',
      label: '6칸',
      model: 'IKEA STORKLINTA 6칸 서랍장',
      size: { widthMm: 1400, depthMm: 500, heightMm: 750 },
      url: 'https://www.ikea.com/gb/en/p/storklinta-chest-of-6-drawers-white-70627550/',
      note: '영국 제품 페이지에서 확인했다. 한국 목록에도 같은 크기의 제품이 있다.',
    }),
  ]),
  item('dressing-table', '화장대', 'main-bedroom'),
  item('nightstand', '협탁', 'main-bedroom'),
  item('full-length-mirror', '전신거울', 'main-bedroom'),
  // 작은방
  item('desk', '책상', 'small-bedroom', [
    modelExample({
      id: 'desk-105',
      label: '폭 105cm',
      model: 'IKEA MICKE 책상',
      size: { widthMm: 1050, depthMm: 500, heightMm: 750 },
      url: 'https://www.ikea.com/kr/ko/p/micke-desk-white-80354276/',
    }),
  ]),
  item('office-chair', '사무용 의자', 'small-bedroom'),
  item('bookcase', '책장', 'small-bedroom', [
    modelExample({
      id: 'bookcase-80',
      label: '폭 80cm',
      model: 'IKEA BILLY 책장',
      size: { widthMm: 800, depthMm: 280, heightMm: 2020 },
      url: 'https://www.ikea.com/kr/ko/p/billy-bookcase-white-00522047/',
    }),
  ]),
  item('desktop-computer', '컴퓨터 본체', 'small-bedroom'),
  item('monitor', '모니터', 'small-bedroom'),
  item('clothes-rack', '행거', 'small-bedroom'),
  item('closet', '옷장', 'small-bedroom'),
  // 아이방
  item('crib', '아기침대', 'kids-room'),
  item('kids-desk', '유아책상', 'kids-room'),
  item('kids-chair', '유아의자', 'kids-room'),
  item('toy-organizer', '장난감 정리함', 'kids-room'),
  item('play-mat', '놀이매트', 'kids-room'),
  item('stroller', '유모차', 'kids-room'),
  // 주방
  item('refrigerator', '냉장고', 'kitchen', [
    modelExample({
      id: 'refrigerator-4-door',
      label: '4도어',
      model: 'LG M874GBB0M1S',
      size: { widthMm: 914, depthMm: 918, heightMm: 1860 },
      url: 'https://www.lge.co.kr/product/refrigerators/m874gbb0m1s?modelId=MD10238826&pdpType=PURCHASE',
      note: '단종 모델이다.',
    }),
  ]),
  item('kimchi-refrigerator', '김치냉장고', 'kitchen', [
    modelExample({
      id: 'kimchi-refrigerator-stand',
      label: '스탠드형',
      model: 'LG K417W143',
      size: { widthMm: 750, depthMm: 801, heightMm: 1797 },
      url: 'https://www.lge.co.kr/product/kimchi-refrigerators/k417w143?modelId=MD10014834&pdpType=PURCHASE',
    }),
  ]),
  item('dining-table', '식탁', 'kitchen', [
    modelExample({
      id: 'dining-table-140',
      label: '폭 140cm',
      model: 'IKEA LISABO 테이블',
      size: { widthMm: 1400, depthMm: 780, heightMm: 740 },
      url: 'https://www.ikea.com/kr/ko/p/lisabo-table-ash-veneer-80365717/',
    }),
  ]),
  item('dining-chair', '식탁의자', 'kitchen', [
    modelExample({
      id: 'dining-chair-standard',
      label: '기본형',
      model: 'IKEA LISABO 의자',
      size: { widthMm: 460, depthMm: 510, heightMm: 800 },
      url: 'https://www.ikea.com/kr/ko/p/lisabo-chair-ash-80457236/',
    }),
  ]),
  item('microwave', '전자레인지', 'kitchen'),
  item('dishwasher', '식기세척기', 'kitchen'),
  item('oven', '오븐', 'kitchen'),
  item('kitchen-cabinet', '주방 수납장', 'kitchen'),
  // 세탁실
  item('washing-machine', '세탁기', 'laundry', [
    modelExample({
      id: 'washing-machine-drum',
      label: '드럼',
      model: 'LG FX25WNC',
      size: { widthMm: 700, depthMm: 830, heightMm: 990 },
      url: 'https://www.lge.co.kr/product/washing-machines/fx25wnc',
    }),
  ]),
  item('dryer', '건조기', 'laundry', [
    modelExample({
      id: 'dryer-standard',
      label: '단독형',
      model: 'LG RD20VNR',
      size: { widthMm: 700, depthMm: 824, heightMm: 990 },
      url: 'https://www.lge.co.kr/product/dryers/rd20vnr',
    }),
  ]),
  item('washer-dryer-tower', '일체형 세탁건조타워', 'laundry'),
  item('drying-rack', '건조대', 'laundry'),
  item('clothing-care-machine', '의류관리기', 'laundry'),
  // 베란다
  item('shelf', '선반', 'balcony'),
  item('bicycle', '자전거', 'balcony'),
  item('camping-box', '캠핑 박스', 'balcony'),
  item('flower-pot', '화분', 'balcony'),
  item('outdoor-unit', '실외기', 'balcony'),
  // 기타
  specialistItem('piano', '피아노', 'etc'),
  item('treadmill', '러닝머신', 'etc'),
  item('exercise-bike', '실내자전거', 'etc'),
  item('suitcase', '캐리어', 'etc'),
  specialistItem('safe', '금고', 'etc'),
];

/** 판매처 안내 한 곳의 외경 예시다. 이사업체의 표준 규격이 아니다. */
function boxExample(id: string, name: string, size: ItemSize): ItemVariant {
  return {
    id,
    label: `${name} (예시)`,
    size,
    sizeBasis: 'packed',
    paddingMm: null,
    weightGrams: null,
    topLoad: { kind: 'unspecified' },
    orientations: [...UPRIGHT],
    parts: null,
    sources: [
      {
        kind: 'operational',
        title: 'Packlinx 이사박스 사이즈 안내',
        url: 'https://www.packlinx.com/guides/%EC%9D%B4%EC%82%AC%EB%B0%95%EC%8A%A4-%EC%82%AC%EC%9D%B4%EC%A6%88-%EA%B7%9C%EA%B2%A9',
        checkedOn: CHECKED_ON,
        note: '외경 기준. 제조사마다 ±20mm 차이가 있다고 안내한다.',
      },
    ],
  };
}

export const BOX_PRESETS: ItemVariant[] = [
  boxExample('box-small', '소형 박스', {
    widthMm: 310,
    depthMm: 210,
    heightMm: 220,
  }),
  boxExample('box-medium', '중형 박스', {
    widthMm: 420,
    depthMm: 300,
    heightMm: 300,
  }),
  boxExample('box-large', '대형 박스', {
    widthMm: 480,
    depthMm: 370,
    heightMm: 360,
  }),
  boxExample('box-extra-large', '특대형 박스', {
    widthMm: 600,
    depthMm: 430,
    heightMm: 400,
  }),
];
