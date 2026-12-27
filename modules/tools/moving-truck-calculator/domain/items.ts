import { BRAND_VARIANTS } from './brand-variants.ts';
import {
  modelExample as checkedModelExample,
  UPRIGHT,
} from './model-example.ts';
import type {
  ItemDefinition,
  ItemSize,
  ItemVariant,
  SpaceId,
} from './types.ts';

const CHECKED_ON = '2026-12-24';
/** 나중에 더한 품목의 규격을 확인한 날. */
const ADDED_CHECKED_ON = '2026-12-25';

const LG = 'https://www.lge.co.kr/product';
const SAMSUNG = 'https://www.samsung.com/sec/support/model';
const IKEA = 'https://www.ikea.com/kr/ko/p';
const ACE_MATTRESS =
  'https://www.acebed.com/product/bed/mattress/view.do?detailsKey=24';
const LIVART_WARDROBE =
  'https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=160&ctrefitem=1&mcrefitem=5';

/** 이 파일의 규격은 모두 같은 날 확인했다. */
function modelExample(
  example: Omit<Parameters<typeof checkedModelExample>[0], 'checkedOn'>
): ItemVariant {
  return checkedModelExample({ ...example, checkedOn: CHECKED_ON });
}

function addedExample(
  example: Omit<Parameters<typeof checkedModelExample>[0], 'checkedOn'>
): ItemVariant {
  return checkedModelExample({ ...example, checkedOn: ADDED_CHECKED_ON });
}

/**
 * 한 통씩 나눠 옮기는 장롱 세트. 문짝과 마감재는 통에 붙인 채로 계산한다.
 * 세트 폭은 통 폭의 합이라 벽에 맞춘 마감재 폭은 들어 있지 않다.
 */
function moduleSet(
  example: Parameters<typeof modelExample>[0],
  count: number
): ItemVariant {
  const whole = modelExample({
    ...example,
    size: { ...example.size, widthMm: example.size.widthMm * count },
  });
  return {
    ...whole,
    movesInParts: true,
    parts: [
      {
        id: 'module',
        label: `한 통 ${example.size.widthMm / 10}cm`,
        size: example.size,
        sizeBasis: 'body',
        paddingMm: null,
        quantity: count,
        weightGrams: null,
        topLoad: { kind: 'unspecified' },
        orientations: [...UPRIGHT],
      },
    ],
  };
}

const HANSSEM_HINGED = {
  model: '한샘 바이엘 채널 붙박이장',
  url: 'https://store.ohou.se/goods/1280792',
  depthMm: 630,
};
const HANSSEM_SLIDING = {
  model: '한샘 바이엘 슬라이딩 붙박이장',
  url: 'https://store.ohou.se/goods/195186',
  depthMm: 696,
};

function hanssemWardrobe(
  id: string,
  { model, url, depthMm }: typeof HANSSEM_HINGED,
  name: string,
  moduleMm: number,
  count: number
): ItemVariant {
  const setup = `${moduleMm / 10}cm ${count}통`;
  return moduleSet(
    {
      id,
      label: `${name}, ${setup}`,
      model,
      size: { widthMm: moduleMm, depthMm, heightMm: 2202 },
      url,
      note: '높이는 위쪽 마감재를 뺀 크기예요. 통 폭은 한샘몰 상품 답변에서 확인했어요. 우리 집 통 수가 다르면 수정에서 바꿔 주세요.',
      keywords: ['옷장', '장농'],
    },
    count
  );
}

function item(
  id: string,
  name: string,
  spaceId: SpaceId,
  variants: ItemVariant[] = [],
  keywords?: string[]
): ItemDefinition {
  return {
    id,
    name,
    spaceId,
    requiresSpecialist: false,
    // 첫 규격이 기본값이라 브랜드 제품은 뒤에 붙인다.
    variants: [...variants, ...(BRAND_VARIANTS[id] ?? [])],
    ...(keywords ? { keywords } : {}),
  };
}

function specialistItem(
  id: string,
  name: string,
  spaceId: SpaceId
): ItemDefinition {
  return { id, name, spaceId, requiresSpecialist: true, variants: [] };
}

/** 식물은 종류가 아니라 화분 크기로 담는다. */
const PLANT_NAMES = [
  ...['소형 식물', '대형 식물', '행잉 플랜트', '선인장', '다육이', '올리브'],
  ...['구아바', '몬스테라', '벤자민', '떡갈고무나무', '고무나무', '버건디'],
  ...['아레카야자', '켄차야자', '테이블야자', '극락조', '쉐프렐라'],
  ...['밍아랄리아', '유칼립투스', '산세베리아', '칼라테아', '보스턴고사리'],
  ...['페페로미아', '아라우카리아', '드라세나 마지나타'],
];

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
    modelExample({
      id: 'sofa-4-seat-chaise',
      label: '4인용, 긴 의자 포함',
      model: 'IKEA KIVIK 4인용소파+긴 의자',
      size: { widthMm: 3180, depthMm: 1630, heightMm: 830 },
      url: `${IKEA}/kivik-4-seat-sofa-with-chaise-longue-gunnared-blue-s49484826/`,
      note: 'ㄱ자 소파의 가장 넓은 폭과 깊이예요. 분리한 크기가 아니에요.',
      keywords: ['카우치'],
    }),
  ]),
  item(
    'tv',
    'TV',
    'living',
    [
      modelExample({
        id: 'tv-65',
        label: '65형, 스탠드 제외',
        model: 'LG OLED65B6HNA',
        size: { widthMm: 1449, depthMm: 46, heightMm: 832 },
        url: 'https://www.lge.co.kr/product/tvs/oled65b6hna-stand',
        note: '깊이 45.9mm를 46mm로 올렸어요. 포장한 크기는 확인하지 못했어요.',
      }),
      modelExample({
        id: 'tv-55-samsung',
        label: '55형, 스탠드 제외',
        model: '삼성 KQ55SH90AFXKR',
        size: { widthMm: 1226, depthMm: 40, heightMm: 709 },
        url: `${SAMSUNG}/KQ55SH90AFXKR/`,
        note: '소수점은 올렸어요. 포장한 크기가 아니에요.',
      }),
      modelExample({
        id: 'tv-65-samsung',
        label: '65형, 스탠드 제외',
        model: '삼성 KQ65QF6AAFXKR',
        size: { widthMm: 1445, depthMm: 77, heightMm: 832 },
        url: `${SAMSUNG}/KQ65QF6AAFXKR/`,
        note: '소수점은 올렸어요. 포장한 크기가 아니에요.',
      }),
      modelExample({
        id: 'tv-75-lg',
        label: '75형, 스탠드 제외',
        model: 'LG 75QNED8MBEA',
        size: { widthMm: 1669, depthMm: 73, heightMm: 963 },
        url: `${LG}/tvs/75qned8mbea-stand`,
        note: '소수점은 올렸어요. 포장한 크기가 아니에요.',
      }),
      modelExample({
        id: 'tv-75-samsung',
        label: '75형, 스탠드 제외',
        model: '삼성 KQ75QF6AAFXKR',
        size: { widthMm: 1669, depthMm: 77, heightMm: 958 },
        url: `${SAMSUNG}/KQ75QF6AAFXKR/`,
        note: '소수점은 올렸어요. 포장한 크기가 아니에요.',
      }),
      modelExample({
        id: 'tv-85-samsung',
        label: '85형, 스탠드 제외',
        model: '삼성 KQ85QNH70AFXKR',
        size: { widthMm: 1901, depthMm: 27, heightMm: 1087 },
        url: `${SAMSUNG}/KQ85QNH70AFXKR/`,
        note: '소수점은 올렸어요. 포장한 크기가 아니에요.',
      }),
    ],
    ['이동형', '스탠바이미']
  ),
  item(
    'tv-stand',
    '거실장',
    'living',
    [
      modelExample({
        id: 'tv-stand-180',
        label: '폭 180cm',
        model: 'IKEA BESTÅ TV장식장',
        size: { widthMm: 1800, depthMm: 420, heightMm: 380 },
        url: 'https://www.ikea.com/kr/ko/p/besta-tv-bench-with-doors-white-selsviken-high-gloss-white-s09299251/',
      }),
    ],
    ['TV장']
  ),
  item('coffee-table', '소파 테이블', 'living'),
  item('massage-chair', '안마의자', 'living', [
    modelExample({
      id: 'massage-chair-lg',
      label: '등받이를 세운 상태',
      model: 'LG MH67BR',
      size: { widthMm: 743, depthMm: 1548, heightMm: 1134 },
      url: `${LG}/massage-chairs/mh67br`,
      note: '등받이를 눕히면 74.3 × 175 × 82cm예요.',
    }),
  ]),
  item('air-purifier', '공기청정기', 'living', [
    modelExample({
      id: 'air-purifier-lg',
      label: '19.8㎡',
      model: 'LG AS065PWHA',
      size: { widthMm: 410, depthMm: 410, heightMm: 561 },
      url: `${LG}/air-purifier/as065pwha`,
    }),
  ]),
  item('standing-air-conditioner', '스탠드 에어컨', 'living', [
    modelExample({
      id: 'standing-air-conditioner-lg',
      label: '실내기',
      model: 'LG FQ17GU1ED2',
      size: { widthMm: 350, depthMm: 295, heightMm: 1840 },
      url: `${LG}/air-conditioners/fq17gu1ed2`,
    }),
  ]),
  item('dehumidifier', '제습기', 'living', [
    modelExample({
      id: 'dehumidifier-lg-20',
      label: '20L',
      model: 'LG DQ205PSVA',
      size: { widthMm: 415, depthMm: 296, heightMm: 715 },
      url: `${LG}/dehumidifiers/dq205psva-akor`,
    }),
  ]),
  item('electric-fan', '선풍기', 'living', [
    modelExample({
      id: 'electric-fan-14',
      label: '14인치',
      model: 'LG LZMK-DCT12',
      size: { widthMm: 420, depthMm: 370, heightMm: 940 },
      url: `${LG}/fan/lzmk-dct12`,
      note: '조립한 크기예요. 날개와 망을 떼면 더 작아져요.',
    }),
  ]),
  item('robot-vacuum', '로봇청소기', 'living', [
    modelExample({
      id: 'robot-vacuum-lg-station',
      label: '스테이션 포함',
      model: 'LG B95AWBTH',
      size: { widthMm: 411, depthMm: 441, heightMm: 497 },
      url: `${LG}/vacuum-cleaners/b95awbth-1`,
      note: '스테이션 크기예요. 로봇 본체는 35.5 × 35.5 × 10.6cm예요.',
    }),
  ]),
  item(
    'cordless-vacuum',
    '무선청소기',
    'living',
    [
      modelExample({
        id: 'cordless-vacuum-lg-tower',
        label: '거치대',
        model: 'LG AX958BWE',
        size: { widthMm: 256, depthMm: 298, heightMm: 1009 },
        url: `${LG}/vacuum-cleaners/ax958bwe-bkor1`,
        note: '거치대 크기예요. 청소기를 꽂은 바깥 크기는 확인하지 못했어요.',
      }),
    ],
    ['스틱청소기']
  ),
  item(
    'recliner',
    '리클라이너',
    'living',
    [
      modelExample({
        id: 'recliner-1-seat',
        label: '1인용',
        model: 'IKEA EKOLSUND',
        size: { widthMm: 890, depthMm: 970, heightMm: 1030 },
        url: `${IKEA}/ekolsund-recliner-gunnared-dark-grey-s09297191/`,
        note: '등받이를 세운 크기예요.',
      }),
    ],
    ['안락의자']
  ),
  item(
    'display-cabinet',
    '장식장',
    'living',
    [
      modelExample({
        id: 'display-cabinet-80',
        label: '유리문 폭 80cm',
        model: 'IKEA RUDSTA',
        size: { widthMm: 800, depthMm: 370, heightMm: 1200 },
        url: `${IKEA}/rudsta-glass-door-cabinet-anthracite-30450138/`,
      }),
    ],
    ['유리장', '진열장']
  ),
  item(
    'floor-lamp',
    '스탠드 조명',
    'living',
    [
      modelExample({
        id: 'floor-lamp-131',
        label: '높이 131cm',
        model: 'IKEA LERSTA',
        size: { widthMm: 250, depthMm: 250, heightMm: 1310 },
        url: `${IKEA}/lersta-floor-reading-lamp-white-70443947/`,
        note: '받침 지름과 높이예요. 조명 팔이 튀어나온 폭은 확인하지 못했어요.',
      }),
    ],
    ['장스탠드', '플로어 램프']
  ),
  item('rug', '러그', 'living', [], ['카펫', '카페트']),
  item('cat-tower', '캣타워', 'living'),
  item(
    'side-table',
    '사이드 테이블',
    'living',
    [
      addedExample({
        id: 'side-table-55',
        label: '폭 55cm',
        model: 'IKEA LACK',
        size: { widthMm: 550, depthMm: 550, heightMm: 450 },
        url: `${IKEA}/lack-side-table-white-10449909/`,
      }),
    ],
    ['보조 테이블']
  ),
  item('console-table', '콘솔', 'living', [], ['콘솔 테이블']),
  item(
    'storage-cabinet',
    '수납장',
    'living',
    [
      addedExample({
        id: 'storage-cabinet-70',
        label: '폭 70cm',
        model: 'IKEA TROTTEN',
        size: { widthMm: 700, depthMm: 350, heightMm: 1100 },
        url: `${IKEA}/trotten-cabinet-with-doors-white-90474773/`,
      }),
      addedExample({
        id: 'storage-cabinet-50',
        label: '폭 50cm',
        model: 'IKEA BAGGEBO',
        size: { widthMm: 500, depthMm: 300, heightMm: 800 },
        url: `${IKEA}/baggebo-cabinet-with-door-white-70483882/`,
      }),
    ],
    ['캐비닛']
  ),
  item(
    'wall-shelf',
    '벽선반',
    'living',
    [
      addedExample({
        id: 'wall-shelf-110',
        label: '폭 110cm',
        model: 'IKEA LACK',
        size: { widthMm: 1100, depthMm: 260, heightMm: 50 },
        url: `${IKEA}/lack-wall-shelf-white-70282181/`,
        note: '벽에서 떼어 낸 크기예요.',
      }),
    ],
    ['벽걸이 선반']
  ),
  item(
    'storage-bench',
    '수납 벤치',
    'living',
    [
      addedExample({
        id: 'storage-bench-100',
        label: '폭 100cm',
        model: 'IKEA PERJOHAN',
        size: { widthMm: 1000, depthMm: 280, heightMm: 450 },
        url: `${IKEA}/perjohan-bench-with-storage-pine-20501317/`,
      }),
      addedExample({
        id: 'storage-bench-80',
        label: '폭 80cm',
        model: 'IKEA KALLSÖ',
        size: { widthMm: 800, depthMm: 380, heightMm: 560 },
        url: `${IKEA}/kallsoe-storage-bench-grey-10599324/`,
      }),
    ],
    ['수납 의자']
  ),
  item('heater', '히터', 'living', [], ['난로', '라디에이터', '온풍기']),
  item(
    'projector-screen',
    '프로젝터 스크린',
    'living',
    [],
    ['빔프로젝터 스크린', '롤스크린']
  ),
  item('speaker', '스피커', 'living', [], ['오디오', '사운드바']),
  item(
    'picture-frame',
    '액자',
    'living',
    [
      addedExample({
        id: 'picture-frame-63',
        label: '61×91cm 그림용',
        model: 'IKEA RÖDALM',
        size: { widthMm: 630, depthMm: 30, heightMm: 930 },
        url: `${IKEA}/roedalm-frame-black-90550111/`,
      }),
    ],
    ['그림', '포스터']
  ),
  item('window-blind', '블라인드', 'living', [], ['롤블라인드']),
  item('partition', '파티션', 'living', [], ['칸막이', '룸 디바이더', '가벽']),
  item(
    'pet-house',
    '반려동물 집',
    'living',
    [],
    ['반려동물용품', '강아지 집', '고양이 집', '개집', '켄넬']
  ),
  // 안방
  item('bed-frame', '침대 프레임', 'main-bedroom', [
    modelExample({
      id: 'bed-frame-queen',
      label: '퀸, 조립 상태',
      model: 'IKEA MALM 높은침대프레임 150x200',
      size: { widthMm: 1660, depthMm: 2090, heightMm: 1000 },
      url: 'https://www.ikea.com/kr/ko/p/malm-bed-frame-high-white-s89005264/',
      note: '조립한 상태의 크기예요. 분해한 부품 크기는 확인하지 못했어요.',
      keywords: ['Q'],
    }),
    modelExample({
      id: 'bed-frame-queen-low',
      label: '퀸, 낮은 머리판, 조립 상태',
      model: 'IKEA SLATTUM 150x200',
      size: { widthMm: 1540, depthMm: 2060, heightMm: 850 },
      url: `${IKEA}/slattum-upholstered-bed-frame-vissle-dark-grey-80571246/`,
      note: '조립한 상태의 크기예요. 분해한 부품 크기는 확인하지 못했어요.',
      keywords: ['Q'],
    }),
  ]),
  item('mattress', '매트리스', 'main-bedroom', [
    modelExample({
      id: 'mattress-queen',
      label: '퀸 150×200cm',
      model: 'IKEA VESTERÖY',
      size: { widthMm: 1500, depthMm: 2000, heightMm: 200 },
      url: 'https://www.ikea.com/kr/ko/p/vesteroey-pocket-sprung-mattress-firm-light-blue-20450643/',
      keywords: ['Q'],
    }),
    modelExample({
      id: 'mattress-super-single',
      label: '슈퍼싱글 110×200cm',
      model: '에이스침대 ROYAL ACE 70s SS',
      size: { widthMm: 1100, depthMm: 2000, heightMm: 370 },
      url: ACE_MATTRESS,
      keywords: ['SS'],
    }),
    modelExample({
      id: 'mattress-double',
      label: '더블 140×200cm',
      model: '에이스침대 ROYAL ACE 70s DD',
      size: { widthMm: 1400, depthMm: 2000, heightMm: 370 },
      url: ACE_MATTRESS,
      keywords: ['DD'],
    }),
    modelExample({
      id: 'mattress-queen-thick',
      label: '퀸 150×200cm, 두께 37cm',
      model: '에이스침대 ROYAL ACE 70s LQ',
      size: { widthMm: 1500, depthMm: 2000, heightMm: 370 },
      url: ACE_MATTRESS,
      keywords: ['Q'],
    }),
    modelExample({
      id: 'mattress-king',
      label: '킹 167×207.5cm',
      model: '에이스침대 ROYAL ACE 70s K',
      size: { widthMm: 1670, depthMm: 2075, heightMm: 370 },
      url: ACE_MATTRESS,
      keywords: ['K'],
    }),
    modelExample({
      id: 'mattress-large-king',
      label: '라지킹 180×207.5cm',
      model: '에이스침대 ROYAL ACE 70s LK1',
      size: { widthMm: 1800, depthMm: 2075, heightMm: 370 },
      url: ACE_MATTRESS,
      keywords: ['LK'],
    }),
    modelExample({
      id: 'mattress-large-king-200',
      label: '라지킹 200×207.5cm',
      model: '에이스침대 ROYAL ACE 70s LK2',
      size: { widthMm: 2000, depthMm: 2075, heightMm: 370 },
      url: ACE_MATTRESS,
      keywords: ['LK'],
    }),
  ]),
  item('wardrobe', '장롱·붙박이장', 'main-bedroom', [
    modelExample({
      id: 'wardrobe-3-door',
      label: '3도어',
      model: 'IKEA BRIMNES 옷장',
      size: { widthMm: 1170, depthMm: 500, heightMm: 1900 },
      url: 'https://www.ikea.com/kr/ko/p/brimnes-wardrobe-with-3-doors-white-10407928/',
    }),
    modelExample({
      id: 'wardrobe-unit-98',
      label: '긴옷장 한 칸, 폭 98cm',
      model: '리바트 뉴트 980 긴옷장',
      size: { widthMm: 980, depthMm: 610, heightMm: 2200 },
      url: LIVART_WARDROBE,
    }),
    moduleSet(
      {
        id: 'wardrobe-2-units',
        label: '폭 196cm, 98cm 2통',
        model: '리바트 뉴트 2000 옷장세트',
        size: { widthMm: 980, depthMm: 610, heightMm: 2200 },
        url: LIVART_WARDROBE,
        keywords: ['옷장', '장농'],
      },
      2
    ),
    moduleSet(
      {
        id: 'wardrobe-10-ja',
        label: '10자, 98cm 3통',
        model: '리바트 뉴트 3000 옷장세트',
        size: { widthMm: 980, depthMm: 610, heightMm: 2200 },
        url: LIVART_WARDROBE,
        keywords: ['옷장', '장농'],
      },
      3
    ),
    hanssemWardrobe(
      'wardrobe-hinged-9-ja',
      HANSSEM_HINGED,
      '여닫이 9자',
      900,
      3
    ),
    hanssemWardrobe(
      'wardrobe-hinged-10-ja',
      HANSSEM_HINGED,
      '여닫이 10자',
      1000,
      3
    ),
    hanssemWardrobe(
      'wardrobe-hinged-12-ja',
      HANSSEM_HINGED,
      '여닫이 12자',
      900,
      4
    ),
    hanssemWardrobe(
      'wardrobe-sliding-9-ja',
      HANSSEM_SLIDING,
      '슬라이딩 9자',
      900,
      3
    ),
    hanssemWardrobe(
      'wardrobe-sliding-10-ja',
      HANSSEM_SLIDING,
      '슬라이딩 10자',
      1000,
      3
    ),
    hanssemWardrobe(
      'wardrobe-sliding-12-ja',
      HANSSEM_SLIDING,
      '슬라이딩 12자',
      900,
      4
    ),
  ]),
  item('drawer-chest', '서랍장', 'main-bedroom', [
    modelExample({
      id: 'drawer-chest-6',
      label: '6칸',
      model: 'IKEA STORKLINTA 6칸 서랍장',
      size: { widthMm: 1400, depthMm: 500, heightMm: 750 },
      url: 'https://www.ikea.com/gb/en/p/storklinta-chest-of-6-drawers-white-70627550/',
      note: '영국 제품 페이지에서 확인했어요. 한국 목록에도 같은 크기의 제품이 있어요.',
    }),
  ]),
  item('dressing-table', '화장대', 'main-bedroom'),
  item('nightstand', '협탁', 'main-bedroom'),
  item('full-length-mirror', '전신거울', 'main-bedroom'),
  item('wall-air-conditioner', '벽걸이 에어컨', 'main-bedroom', [
    modelExample({
      id: 'wall-air-conditioner-lg-6',
      label: '실내기 6평형',
      model: 'LG SQ06GJ1WFS',
      size: { widthMm: 837, depthMm: 189, heightMm: 308 },
      url: `${LG}/air-conditioners/sq06gj1wfs`,
      note: '실내기 크기예요. 실외기는 따로 담아 주세요.',
    }),
  ]),
  {
    ...item(
      'stone-bed',
      '돌침대',
      'main-bedroom',
      [
        modelExample({
          id: 'stone-bed-queen',
          label: '퀸 프레임',
          model: '장수돌침대 맥반석 퀸',
          size: { widthMm: 1600, depthMm: 2150, heightMm: 1000 },
          url: 'https://www.costco.co.kr/FurnitureBeddingHome/StoneLoess-Beds/p/668737',
          note: '조립한 프레임 크기예요. 돌판을 떼어 따로 옮기는지 이사업체에 물어보세요.',
        }),
      ],
      ['흙침대', '온열침대']
    ),
    requiresSpecialist: true,
  },
  item(
    'bedding-bundle',
    '이불 보따리',
    'main-bedroom',
    [],
    ['이불', '침구', '이불가방', '쿠션', '블랭킷', '담요']
  ),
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
  item(
    'desktop-computer',
    '컴퓨터 본체',
    'small-bedroom',
    [],
    ['데스크탑', '데스크톱']
  ),
  item('monitor', '모니터', 'small-bedroom'),
  item('clothes-rack', '행거', 'small-bedroom', [], ['헹거', '행거랙']),
  item('closet', '옷장', 'small-bedroom'),
  item('window-air-conditioner', '창문형 에어컨', 'small-bedroom', [
    modelExample({
      id: 'window-air-conditioner-lg-6',
      label: '6평형',
      model: 'LG WQ06FEWBS',
      size: { widthMm: 329, depthMm: 259, heightMm: 925 },
      url: 'https://www.lge.co.kr/air-conditioners/wq06fewbs',
      note: '본체 크기예요. 창틀에 끼우는 연장 키트는 따로예요.',
    }),
  ]),
  item(
    'desk-drawer-unit',
    '책상 서랍',
    'small-bedroom',
    [
      modelExample({
        id: 'desk-drawer-unit-36',
        label: '폭 36cm',
        model: 'IKEA ALEX 서랍유닛',
        size: { widthMm: 360, depthMm: 580, heightMm: 700 },
        url: `${IKEA}/alex-drawer-unit-white-40473549/`,
      }),
    ],
    ['이동식 서랍', '서랍유닛']
  ),
  item(
    'folding-mattress',
    '접이식 매트리스',
    'small-bedroom',
    [
      modelExample({
        id: 'folding-mattress-62',
        label: '접은 크기',
        model: 'IKEA SLÄKT',
        size: { widthMm: 620, depthMm: 480, heightMm: 360 },
        url: `${IKEA}/slaekt-pouffe-mattress-foldable-vissle-beige-green-20590356/`,
        note: '접은 크기예요.',
      }),
    ],
    ['토퍼', '3단 매트리스']
  ),
  item('printer', '프린터', 'small-bedroom', [], ['복합기', '인쇄기']),
  item(
    'instrument-case',
    '악기 케이스',
    'small-bedroom',
    [],
    ['악기', '기타', '첼로', '바이올린']
  ),
  // 아이방
  item('crib', '아기침대', 'kids-room'),
  item('kids-desk', '유아책상', 'kids-room'),
  item('kids-chair', '유아의자', 'kids-room'),
  item('toy-organizer', '장난감 정리함', 'kids-room'),
  item('play-mat', '놀이매트', 'kids-room'),
  item('stroller', '유모차', 'kids-room'),
  item(
    'bunk-bed',
    '이층침대',
    'kids-room',
    [
      modelExample({
        id: 'bunk-bed-90',
        label: '매트리스 폭 90cm',
        model: 'IKEA MYDAL',
        size: { widthMm: 970, depthMm: 2060, heightMm: 1570 },
        url: `${IKEA}/mydal-bunk-bed-frame-white-10448311/`,
        note: '조립한 크기예요. 분해한 부품 크기가 아니에요.',
      }),
    ],
    ['2층침대', '벙커침대']
  ),
  // 주방
  item('refrigerator', '냉장고', 'kitchen', [
    modelExample({
      id: 'refrigerator-4-door',
      label: '4도어',
      model: 'LG M874GBB0M1S',
      size: { widthMm: 914, depthMm: 918, heightMm: 1860 },
      url: 'https://www.lge.co.kr/product/refrigerators/m874gbb0m1s?modelId=MD10238826&pdpType=PURCHASE',
      note: '단종된 모델이에요.',
    }),
    modelExample({
      id: 'refrigerator-lg-871',
      label: '4도어 871L',
      model: 'LG M876GBB231',
      size: { widthMm: 914, depthMm: 918, heightMm: 1860 },
      url: `${LG}/refrigerators/m876gbb231`,
    }),
    modelExample({
      id: 'refrigerator-lg-628',
      label: '4도어 628L, 깊이가 얕은 Fit & Max',
      model: 'LG D646GBB021',
      size: { widthMm: 914, depthMm: 709, heightMm: 1860 },
      url: `${LG}/refrigerators/d646gbb021`,
      note: '깊이에 후면 핸들이 들어 있어요. 빼면 69.8cm예요.',
    }),
    modelExample({
      id: 'refrigerator-samsung-640',
      label: '4도어 640L, 키친핏 Max',
      model: '삼성 RM70F63R2Z',
      size: { widthMm: 912, depthMm: 697, heightMm: 1853 },
      url: `${SAMSUNG}/RM70F63R2Z/`,
      note: '깊이에 후면 핸들이 들어 있어요. 빼면 68.3cm예요.',
      keywords: ['비스포크'],
    }),
    modelExample({
      id: 'refrigerator-samsung-615',
      label: '4도어 615L, 키친핏',
      model: '삼성 RF60DB9KF201',
      size: { widthMm: 912, depthMm: 683, heightMm: 1853 },
      url: `${SAMSUNG}/RF60DB9KF201/`,
      keywords: ['비스포크'],
    }),
    modelExample({
      id: 'refrigerator-lg-832',
      label: '양문형 832L',
      model: 'LG S834MEE111',
      size: { widthMm: 913, depthMm: 913, heightMm: 1790 },
      url: `${LG}/refrigerators/s834mee111`,
    }),
    modelExample({
      id: 'refrigerator-samsung-852',
      label: '양문형 852L',
      model: '삼성 RS70F84N2Y',
      size: { widthMm: 912, depthMm: 892, heightMm: 1780 },
      url: `${SAMSUNG}/RS70F84N2Y/`,
      keywords: ['비스포크'],
    }),
    modelExample({
      id: 'refrigerator-lg-333',
      label: '2도어 333L',
      model: 'LG Q336MEE133',
      size: { widthMm: 597, depthMm: 674, heightMm: 1860 },
      url: `${LG}/refrigerators/q336mee133`,
    }),
    modelExample({
      id: 'refrigerator-samsung-409',
      label: '1도어 409L, 키친핏',
      model: '삼성 RR40C7905AP',
      size: { widthMm: 595, depthMm: 688, heightMm: 1853 },
      url: `${SAMSUNG}/RR40C7905AP/`,
      keywords: ['비스포크'],
    }),
    modelExample({
      id: 'refrigerator-smeg-270',
      label: '1도어 270L',
      model: '스메그 FAB28RDPP5',
      size: { widthMm: 601, depthMm: 728, heightMm: 1530 },
      url: 'https://j-collection.co.kr/product/product_view.php?pseq=4495',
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
    modelExample({
      id: 'kimchi-refrigerator-samsung-490',
      label: '4도어 490L',
      model: '삼성 RK70F49M1A',
      size: { widthMm: 799, depthMm: 794, heightMm: 1853 },
      url: `${SAMSUNG}/RK70F49M1A/`,
      keywords: ['비스포크', '김치플러스'],
    }),
    modelExample({
      id: 'kimchi-refrigerator-samsung-418',
      label: '4도어 418L, 키친핏 Max',
      model: '삼성 RK80F42C2A',
      size: { widthMm: 799, depthMm: 697, heightMm: 1853 },
      url: `${SAMSUNG}/RK80F42C2A/`,
      keywords: ['비스포크', '김치플러스'],
    }),
  ]),
  item(
    'dining-table',
    '식탁',
    'kitchen',
    [
      modelExample({
        id: 'dining-table-140',
        label: '4인용 폭 140cm',
        model: 'IKEA LISABO 테이블',
        size: { widthMm: 1400, depthMm: 780, heightMm: 740 },
        url: 'https://www.ikea.com/kr/ko/p/lisabo-table-ash-veneer-80365717/',
      }),
      modelExample({
        id: 'dining-table-220',
        label: '6인용 폭 220cm',
        model: 'IKEA MÖRBYLÅNGA 테이블',
        size: { widthMm: 2200, depthMm: 1000, heightMm: 740 },
        url: `${IKEA}/moerbylanga-table-oak-veneer-brown-stained-80365802/`,
      }),
    ],
    ['카페 테이블']
  ),
  item(
    'dining-chair',
    '식탁의자',
    'kitchen',
    [
      modelExample({
        id: 'dining-chair-standard',
        label: '기본형',
        model: 'IKEA LISABO 의자',
        size: { widthMm: 460, depthMm: 510, heightMm: 800 },
        url: 'https://www.ikea.com/kr/ko/p/lisabo-chair-ash-80457236/',
      }),
    ],
    ['카페 의자']
  ),
  item(
    'microwave',
    '전자레인지',
    'kitchen',
    [
      modelExample({
        id: 'microwave-samsung-23',
        label: '23L',
        model: '삼성 MS23C3535AW',
        size: { widthMm: 489, depthMm: 374, heightMm: 275 },
        url: `${SAMSUNG}/MS23C3535AW/`,
      }),
    ],
    ['전자렌지']
  ),
  item('dishwasher', '식기세척기', 'kitchen', [
    modelExample({
      id: 'dishwasher-lg-14',
      label: '프리스탠딩 14인용',
      model: 'LG DFE6BGE',
      size: { widthMm: 598, depthMm: 600, heightMm: 845 },
      url: `${LG}/dishwashers/dfe6bge`,
    }),
  ]),
  item('oven', '오븐', 'kitchen', [
    modelExample({
      id: 'oven-lg-39',
      label: '광파오븐 39L',
      model: 'LG ML39BW',
      size: { widthMm: 540, depthMm: 523, heightMm: 325 },
      url: `${LG}/microwaves-and-ovens/ml39bw`,
    }),
    modelExample({
      id: 'oven-lg-32',
      label: '광파오븐 32L',
      model: 'LG MLJ32ERS',
      size: { widthMm: 527, depthMm: 480, heightMm: 394 },
      url: `${LG}/microwaves-and-ovens/mlj32ers`,
    }),
  ]),
  item('kitchen-cabinet', '주방 수납장', 'kitchen'),
  item('freezer', '냉동고', 'kitchen', [
    modelExample({
      id: 'freezer-lg-1-door',
      label: '1도어',
      model: 'LG Y326GQ7',
      size: { widthMm: 598, depthMm: 670, heightMm: 1860 },
      url: `${LG}/convertible-refrigerators/y326gq7`,
    }),
  ]),
  item(
    'wine-cellar',
    '와인셀러',
    'kitchen',
    [
      modelExample({
        id: 'wine-cellar-lg-81',
        label: '81병',
        model: 'LG W0812GG',
        size: { widthMm: 595, depthMm: 585, heightMm: 1488 },
        url: `${LG}/winecellar/w0812gg`,
      }),
      modelExample({
        id: 'wine-cellar-lg-8',
        label: '8병',
        model: 'LG W0082GBE',
        size: { widthMm: 282, depthMm: 534, heightMm: 497 },
        url: `${LG}/winecellar/w0082gbe`,
      }),
    ],
    ['와인 냉장고']
  ),
  item('water-purifier', '정수기', 'kitchen'),
  item('gas-range', '가스레인지', 'kitchen', [], ['가스렌지']),
  item(
    'dining-bench',
    '식탁 벤치',
    'kitchen',
    [
      modelExample({
        id: 'dining-bench-103',
        label: '폭 103cm',
        model: 'IKEA ÅLHULT',
        size: { widthMm: 1030, depthMm: 360, heightMm: 450 },
        url: `${IKEA}/alhult-bench-beige-brown-70603097/`,
      }),
    ],
    ['벤치의자']
  ),
  item(
    'trolley',
    '트롤리',
    'kitchen',
    [
      modelExample({
        id: 'trolley-45',
        label: '3단',
        model: 'IKEA RÅSKOG',
        size: { widthMm: 450, depthMm: 350, heightMm: 770 },
        url: `${IKEA}/raskog-trolley-white-20586788/`,
      }),
    ],
    ['이동식 수납']
  ),
  item(
    'kitchen-island',
    '아일랜드 식탁',
    'kitchen',
    [
      addedExample({
        id: 'kitchen-island-126',
        label: '폭 126cm',
        model: 'IKEA VADHOLMA',
        size: { widthMm: 1260, depthMm: 790, heightMm: 900 },
        url: `${IKEA}/vadholma-kitchen-island-black-oak-80359189/`,
        note: '따로 놓는 제품이에요. 바닥이나 벽에 고정했다면 이사업체에 물어보세요.',
      }),
    ],
    ['아일랜드장', '조리대']
  ),
  item('slim-cabinet', '틈새 수납장', 'kitchen', [], ['틈새장', '슬림 수납장']),
  item(
    'bar-stool',
    '바 스툴',
    'kitchen',
    [
      addedExample({
        id: 'bar-stool-95',
        label: '등받이, 높이 95cm',
        model: 'IKEA FRANKLIN',
        size: { widthMm: 500, depthMm: 440, heightMm: 950 },
        url: `${IKEA}/franklin-bar-stool-with-backrest-foldable-counter-height-white-white-10404878/`,
        note: '펼친 크기예요.',
      }),
    ],
    ['바 의자', '홈바 의자']
  ),
  item(
    'trash-bin',
    '휴지통',
    'kitchen',
    [
      addedExample({
        id: 'trash-bin-25',
        label: '25L',
        model: 'IKEA KNÖCKLA',
        size: { widthMm: 380, depthMm: 270, heightMm: 435 },
        url: `${IKEA}/knoeckla-pedal-bin-dark-grey-70514096/`,
      }),
    ],
    ['쓰레기통']
  ),
  // 세탁실
  item('washing-machine', '세탁기', 'laundry', [
    modelExample({
      id: 'washing-machine-drum',
      label: '드럼 25kg',
      model: 'LG FX25WNC',
      size: { widthMm: 700, depthMm: 830, heightMm: 990 },
      url: 'https://www.lge.co.kr/product/washing-machines/fx25wnc',
    }),
    modelExample({
      id: 'washing-machine-samsung-25',
      label: '드럼 25kg',
      model: '삼성 WF25CB8895BW',
      size: { widthMm: 686, depthMm: 875, heightMm: 984 },
      url: `${SAMSUNG}/WF25CB8895BW/`,
      keywords: ['비스포크'],
    }),
    modelExample({
      id: 'washing-machine-samsung-combo',
      label: '세탁건조기 한 대, 세탁 25kg·건조 20kg',
      model: '삼성 WD90H25AHS',
      size: { widthMm: 686, depthMm: 875, heightMm: 1110 },
      url: `${SAMSUNG}/WD90H25AHS/`,
      keywords: ['비스포크', '콤보'],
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
    modelExample({
      id: 'dryer-samsung-22',
      label: '22kg',
      model: '삼성 DV90F22CDS',
      size: { widthMm: 686, depthMm: 872, heightMm: 984 },
      url: `${SAMSUNG}/DV90F22CDS/`,
      keywords: ['비스포크'],
    }),
  ]),
  item(
    'washer-dryer-tower',
    '일체형 세탁건조타워',
    'laundry',
    [
      modelExample({
        id: 'washer-dryer-tower-lg',
        label: '워시타워 세탁 23kg·건조 21kg',
        model: 'LG W2321EEAM',
        size: { widthMm: 700, depthMm: 830, heightMm: 1890 },
        url: `${LG}/all-in-one-laundry/w2321eeam-akor1`,
      }),
      modelExample({
        id: 'washer-dryer-tower-samsung',
        label: '원바디 세탁 25kg·건조 22kg',
        model: '삼성 WH90F2522AAHS',
        size: { widthMm: 686, depthMm: 875, heightMm: 1890 },
        url: `${SAMSUNG}/WH90F2522AAHS/`,
        keywords: ['비스포크'],
      }),
    ],
    ['워시타워', '원바디']
  ),
  item('drying-rack', '건조대', 'laundry'),
  item(
    'clothing-care-machine',
    '의류관리기',
    'laundry',
    [
      modelExample({
        id: 'clothing-care-lg-3',
        label: '스타일러 3벌',
        model: 'LG SC3GBE50',
        size: { widthMm: 445, depthMm: 600, heightMm: 1850 },
        url: `${LG}/lg-styler/sc3gbe50`,
      }),
      modelExample({
        id: 'clothing-care-lg-5',
        label: '스타일러 5벌',
        model: 'LG SC5GMR80S',
        size: { widthMm: 600, depthMm: 620, heightMm: 1965 },
        url: `${LG}/lg-styler/sc5gmr80s`,
      }),
      modelExample({
        id: 'clothing-care-samsung-3',
        label: '에어드레서 일반 용량',
        model: '삼성 DF18CB8700CR',
        size: { widthMm: 445, depthMm: 595, heightMm: 1960 },
        url: `${SAMSUNG}/DF18CB8700CR/`,
        keywords: ['비스포크'],
      }),
      modelExample({
        id: 'clothing-care-samsung-5',
        label: '에어드레서 대용량',
        model: '삼성 DF90H24R4D',
        size: { widthMm: 595, depthMm: 595, heightMm: 1960 },
        url: `${SAMSUNG}/DF90H24R4D/`,
        keywords: ['비스포크'],
      }),
    ],
    ['스타일러', '에어드레서']
  ),
  // 베란다
  item('shelf', '선반', 'balcony'),
  item('bicycle', '자전거', 'balcony'),
  item('camping-box', '캠핑 박스', 'balcony'),
  item('flower-pot', '화분', 'balcony', [], PLANT_NAMES),
  item(
    'outdoor-unit',
    '실외기',
    'balcony',
    [
      modelExample({
        id: 'outdoor-unit-lg',
        label: '배관 커버 제외',
        model: 'LG FQ17GU1ED2 실외기',
        size: { widthMm: 870, depthMm: 330, heightMm: 650 },
        url: `${LG}/air-conditioners/fq17gu1ed2`,
        note: '배관 커버와 다리를 달면 97.5 × 39 × 65cm예요.',
      }),
    ],
    ['에어컨']
  ),
  item(
    'recycling-bin',
    '분리수거함',
    'balcony',
    [
      modelExample({
        id: 'recycling-bin-60',
        label: '60L',
        model: 'IKEA SORTERA',
        size: { widthMm: 410, depthMm: 550, heightMm: 450 },
        url: `${IKEA}/sortera-sorting-bin-with-insert-and-lid-s29651595/`,
      }),
    ],
    ['재활용통', '쓰레기통']
  ),
  item('crock', '항아리', 'balcony', [], ['장독', '김칫독']),
  item('golf-bag', '골프백', 'balcony', [], ['골프채', '캐디백']),
  // 기타
  item('shoe-cabinet', '신발장', 'etc', [
    modelExample({
      id: 'shoe-cabinet-80',
      label: '폭 80cm',
      model: 'IKEA KLEPPSTAD',
      size: { widthMm: 800, depthMm: 350, heightMm: 1170 },
      url: `${IKEA}/kleppstad-shoe-cabinet-storage-white-90508914/`,
    }),
  ]),
  specialistItem('piano', '피아노', 'etc'),
  item('treadmill', '러닝머신', 'etc', [], ['운동기구']),
  item('exercise-bike', '실내자전거', 'etc', [], ['운동기구']),
  item('suitcase', '캐리어', 'etc'),
  specialistItem('safe', '금고', 'etc'),
  item('display-table', '진열 테이블', 'etc', [], ['매대']),
  item('shop-counter', '카운터', 'etc', [], ['계산대']),
  item('display-rack', '진열대', 'etc', [], ['매장 선반']),
  item(
    'showcase',
    '쇼케이스',
    'etc',
    [
      addedExample({
        id: 'showcase-73',
        label: '유리문 폭 73cm',
        model: 'IKEA MILSBO',
        size: { widthMm: 730, depthMm: 420, heightMm: 1750 },
        url: `${IKEA}/milsbo-glass-door-cabinet-white-10396425/`,
        note: '냉장 기능이 없는 유리장이에요.',
      }),
    ],
    ['유리 진열장']
  ),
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
        note: '바깥 크기 기준이에요. 제조사마다 ±2cm 차이가 있다고 안내해요.',
      },
    ],
  };
}

/** 판매처가 외측규격으로 적은 플라스틱 이사박스다. */
function danplaExample(
  id: string,
  name: string,
  model: string,
  size: ItemSize
): ItemVariant {
  return {
    ...boxExample(id, name, size),
    keywords: ['이사박스', '플라스틱', model],
    sources: [
      {
        kind: 'operational',
        title: `플라스틱마켓 단프라박스 ${model}`,
        url: 'https://p-market.co.kr/category/%EB%8B%A8%ED%94%84%EB%9D%BC%EA%B3%A8%ED%8C%90%EC%A7%80%EB%B0%95%EC%8A%A4/29/',
        checkedOn: CHECKED_ON,
        note: '바깥 크기 기준이에요.',
      },
    ],
  };
}

/** 제품 페이지에 바깥 크기를 적은 플라스틱 상자다. 이사업체의 표준 규격이 아니다. */
function plasticBoxExample(box: {
  id: string;
  name: string;
  model: string;
  size: ItemSize;
  url: string;
  note?: string;
  keywords: string[];
}): ItemVariant {
  return {
    ...boxExample(box.id, box.name, box.size),
    keywords: ['플라스틱', ...box.keywords],
    sources: [
      {
        kind: 'operational',
        title: box.model,
        url: box.url,
        checkedOn: CHECKED_ON,
        note: box.note ?? '바깥 크기 기준이에요.',
      },
    ],
  };
}

const P_MARKET = 'https://p-market.co.kr/product';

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
  danplaExample('danpla-small', '단프라 소형 박스', 'AB형 1호', {
    widthMm: 480,
    depthMm: 345,
    heightMm: 345,
  }),
  danplaExample('danpla-medium', '단프라 중형 박스', 'AB형 2호', {
    widthMm: 600,
    depthMm: 410,
    heightMm: 470,
  }),
  danplaExample('danpla-large', '단프라 대형 박스', 'AB형 3호', {
    widthMm: 700,
    depthMm: 450,
    heightMm: 500,
  }),
  {
    ...boxExample('danpla-daiso', '다이소 단프라 박스', {
      widthMm: 550,
      depthMm: 400,
      heightMm: 360,
    }),
    keywords: ['이사박스', '플라스틱'],
    sources: [
      {
        kind: 'operational',
        title: '다이소몰 모던 단프라 박스 55×40×36cm',
        url: 'https://www.daisomall.co.kr/pd/pdr/SCR_PDR_0001?pdNo=10273381',
        checkedOn: CHECKED_ON,
        note: '바깥 크기인지 안쪽 크기인지 적혀 있지 않아요.',
      },
    ],
  },
  danplaExample('danpla-clothes', '단프라 의류 박스', 'A형 11호', {
    widthMm: 900,
    depthMm: 500,
    heightMm: 400,
  }),
  plasticBoxExample({
    id: 'crate-small',
    name: '플라스틱 상자 48L',
    model: '플라스틱마켓 사각상자 2호',
    size: { widthMm: 520, depthMm: 360, heightMm: 320 },
    url: `${P_MARKET}/list.html?cate_no=28`,
    keywords: ['운반상자', '공구상자'],
  }),
  plasticBoxExample({
    id: 'crate-medium',
    name: '플라스틱 상자 56L',
    model: '플라스틱마켓 운반상자 1호',
    size: { widthMm: 600, depthMm: 450, heightMm: 298 },
    url: `${P_MARKET}/detail.html?product_no=63`,
    keywords: ['운반상자'],
  }),
  plasticBoxExample({
    id: 'crate-large',
    name: '이사 바구니 83L',
    model: '플라스틱마켓 운반상자 특대A',
    size: { widthMm: 725, depthMm: 470, heightMm: 330 },
    url: `${P_MARKET}/detail.html?product_no=73`,
    keywords: ['이사박스', '운반상자'],
  }),
  plasticBoxExample({
    id: 'crate-extra-large',
    name: '플라스틱 상자 136L',
    model: '플라스틱마켓 운반특대 3호A',
    size: { widthMm: 825, depthMm: 575, heightMm: 420 },
    url: `${P_MARKET}/detail.html?product_no=76`,
    keywords: ['운반상자'],
  }),
  plasticBoxExample({
    id: 'living-box-65',
    name: '리빙박스 65L',
    model: 'IKEA SAMLA 65L',
    size: { widthMm: 570, depthMm: 390, heightMm: 420 },
    url: `${IKEA}/samla-box-with-lid-transparent-s59440766/`,
    note: '뚜껑을 덮은 크기예요.',
    keywords: ['수납박스', '이케아', '투명'],
  }),
  plasticBoxExample({
    id: 'living-box-130',
    name: '리빙박스 130L',
    model: 'IKEA SAMLA 130L',
    size: { widthMm: 790, depthMm: 570, heightMm: 430 },
    url: `${IKEA}/samla-box-with-lid-transparent-s09440820/`,
    note: '뚜껑을 덮은 크기예요.',
    keywords: ['수납박스', '이케아', '투명'],
  }),
];
