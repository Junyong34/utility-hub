import assert from 'node:assert/strict';
import test from 'node:test';

import { findPackingHint, searchCatalog } from './catalog-search.ts';
import { MOVING_DATA } from './data.ts';

const variant = (id, label, keywords) => ({ id, label, keywords });
const DATA = {
  items: [
    {
      id: 'fridge',
      name: '냉장고',
      variants: [
        variant('fridge-samsung', '4도어 키친핏 640L (예시: 삼성 RM70)'),
        variant('fridge-lg', '4도어 871L (예시: LG M876)'),
      ],
    },
    {
      id: 'dishwasher',
      name: '식기세척기',
      variants: [variant('dish-14', '프리스탠딩 14인용 (예시: LG DFE6)')],
    },
    {
      id: 'table',
      name: '식탁',
      variants: [variant('table-4', '4인용 폭 140cm (예시: IKEA LISABO)')],
    },
    {
      id: 'tv',
      name: 'TV',
      variants: [
        variant('tv-65', '65형, 스탠드 제외 (예시: LG OLED65)'),
        variant('tv-75', '75형, 스탠드 제외 (예시: 삼성 KQ75)'),
      ],
    },
    {
      id: 'mattress',
      name: '매트리스',
      variants: [
        variant('mattress-lk', '라지킹 (예시: 에이스침대)', ['LK']),
        variant('mattress-k', '킹 (예시: 에이스침대)', ['K']),
        variant('mattress-q', '퀸 (예시: 에이스침대)', ['Q']),
      ],
    },
    { id: 'coffee-table', name: '소파 테이블', variants: [] },
    {
      id: 'clothing-care',
      name: '의류관리기',
      keywords: ['스타일러'],
      variants: [],
    },
  ],
  boxPresets: [
    variant('danpla-l', '단프라 대형 박스 (예시)'),
    variant('danpla-m', '단프라 중형 박스 (예시)'),
  ],
};

const variantIds = query =>
  searchCatalog(DATA, query).variants.map(match => match.variant.id);
const itemIds = query => searchCatalog(DATA, query).items.map(({ id }) => id);

test('브랜드·품목·특징·용량을 순서와 상관없이 함께 검색할 수 있다', () => {
  for (const query of [
    '삼성 냉장고',
    '냉장고 삼성',
    '삼성냉장고',
    '키친핏',
    '640L',
    'rm70',
  ])
    assert.deepEqual(variantIds(query), ['fridge-samsung'], query);
});

test('한글과 영문 브랜드, 인치와 형은 같은 말로 찾는다', () => {
  assert.deepEqual(variantIds('엘지 냉장고'), ['fridge-lg']);
  assert.deepEqual(variantIds('이케아'), ['table-4']);
  for (const query of ['75인치', '75인치TV', 'TV 75', '75"'])
    assert.deepEqual(variantIds(query), ['tv-75'], query);
});

test('숫자는 더 큰 숫자의 일부와 섞이지 않는다', () => {
  assert.deepEqual(variantIds('4인용'), ['table-4']);
});

test('침대 크기 약어는 다른 단어의 글자와 섞이지 않는다', () => {
  assert.deepEqual(variantIds('K'), ['mattress-k']);
  assert.deepEqual(variantIds('매트리스 lk'), ['mattress-lk']);
});

test('딱 맞는 단어를 가진 규격이 먼저 나온다', () => {
  assert.deepEqual(variantIds('킹'), ['mattress-k', 'mattress-lk']);
});

test('박스는 품목 없이 규격으로 나온다', () => {
  assert.deepEqual(searchCatalog(DATA, '단프라 중형').variants, [
    { item: null, variant: DATA.boxPresets[1] },
  ]);
});

test('품목 이름은 띄어쓰기와 별칭으로도 찾고 규격이 없어도 카드가 나온다', () => {
  assert.deepEqual(itemIds('소파테이블'), ['coffee-table']);
  assert.deepEqual(itemIds('스타일러'), ['clothing-care']);
  assert.deepEqual(itemIds('삼성 냉장고'), []);
});

test('검색어가 비었거나 맞는 짐이 없으면 결과도 비어 있다', () => {
  for (const query of ['', '   ', '우주선', '삼성 식탁'])
    assert.deepEqual(searchCatalog(DATA, query), {
      items: [],
      variants: [],
      alternatives: [],
    });
});

test('집에 두거나 설치 업체가 옮기는 가전과 박스에 담는 짐은 다르게 안내한다', () => {
  assert.equal(findPackingHint('빌트인 식기세척기'), 'installed');
  assert.equal(findPackingHint('쿠쿠 인덕션'), 'installed');
  assert.equal(findPackingHint('전기밥솥'), 'boxed');
  assert.equal(findPackingHint('냉장고'), null);
});

// ---- 운영 자료 ----

const ALL = [
  ...MOVING_DATA.items.flatMap(item => item.variants),
  ...MOVING_DATA.boxPresets,
];

test('운영 자료의 모든 규격은 출처 주소와 확인일이 있고 정수 mm로 적혀 있다', () => {
  const invalid = ALL.filter(
    ({ size, sources }) =>
      !Object.values(size).every(mm => Number.isInteger(mm) && mm > 0) ||
      sources.length === 0 ||
      !sources.every(
        ({ url, checkedOn }) =>
          url?.startsWith('https://') && /^\d{4}-\d{2}-\d{2}$/.test(checkedOn)
      )
  );
  assert.deepEqual(
    invalid.map(({ id }) => id),
    []
  );
  assert.equal(new Set(ALL.map(({ id }) => id)).size, ALL.length);
});

test('저장한 짐 목록이 가리키는 처음 규격 ID와 크기를 유지한다', () => {
  const sizes = new Map(ALL.map(({ id, size }) => [id, Object.values(size)]));
  const original = {
    'sofa-3-seat': [2280, 950, 830],
    'tv-65': [1449, 46, 832],
    'tv-stand-180': [1800, 420, 380],
    'bed-frame-queen': [1660, 2090, 1000],
    'mattress-queen': [1500, 2000, 200],
    'wardrobe-3-door': [1170, 500, 1900],
    'drawer-chest-6': [1400, 500, 750],
    'desk-105': [1050, 500, 750],
    'bookcase-80': [800, 280, 2020],
    'refrigerator-4-door': [914, 918, 1860],
    'kimchi-refrigerator-stand': [750, 801, 1797],
    'dining-table-140': [1400, 780, 740],
    'dining-chair-standard': [460, 510, 800],
    'washing-machine-drum': [700, 830, 990],
    'dryer-standard': [700, 824, 990],
    'box-small': [310, 210, 220],
    'box-medium': [420, 300, 300],
    'box-large': [480, 370, 360],
    'box-extra-large': [600, 430, 400],
  };
  assert.deepEqual(
    Object.fromEntries(Object.keys(original).map(id => [id, sizes.get(id)])),
    original
  );
});

test('사용자가 자주 쓰는 말로 운영 자료의 규격을 찾는다', () => {
  const missing = [
    '삼성 냉장고',
    'LG 냉장고',
    '키친핏',
    '양문형',
    '스메그',
    '75인치',
    '삼성 65인치',
    '퀸',
    '슈퍼싱글',
    '라지킹',
    '단프라 중형',
    '워시타워',
    '스타일러',
    '에어드레서',
    '드럼세탁기',
    '4인 소파',
    '6인 식탁',
    '10자 장롱',
    '한샘 붙박이장',
    '슬라이딩 붙박이장 12자',
    '리바트 붙박이장',
  ].filter(query => searchCatalog(MOVING_DATA, query).variants.length === 0);
  assert.deepEqual(missing, []);
});

test('보고서의 검색어 24개와 별칭·대안·건조대 정확도가 의도대로 동작한다', () => {
  const result = query => searchCatalog(MOVING_DATA, query);

  // 건조대: 품목은 나오지만 세탁건조기 등 무관한 규격은 나오지 않는다.
  assert.deepEqual(
    result('건조대').items.map(({ id }) => id),
    ['drying-rack']
  );
  assert.deepEqual(result('건조대').variants, []);

  // 별칭: 전자렌지 → 전자레인지(23L), 헹거 → 행거
  assert.deepEqual(
    result('전자렌지').items.map(({ id }) => id),
    ['microwave']
  );
  assert.deepEqual(
    result('전자렌지').variants.map(({ variant }) => variant.id),
    ['microwave-samsung-23']
  );
  assert.deepEqual(
    result('헹거').items.map(({ id }) => id),
    ['clothes-rack']
  );

  // 대안: 게이밍 의자 → 사무용 의자를 alternatives로 제시하고 자동 추가하지 않는다.
  assert.deepEqual(result('게이밍 의자').items, []);
  assert.deepEqual(result('게이밍 의자').variants, []);
  assert.deepEqual(
    result('게이밍 의자').alternatives.map(({ id }) => id),
    ['office-chair']
  );

  // 옷박스는 잔짐 박스 입력 안내로 연결하고, 일반 '박스' 검색은 기존 규격을 유지한다.
  assert.equal(findPackingHint('옷박스'), 'boxed');
  assert.equal(findPackingHint('박스'), null);
  assert.ok(result('박스').variants.length > 0);

  // 붙여 쓴 검색, 규격만 찾는 검색 유지
  assert.ok(result('삼성냉장고').variants.length > 0);
  assert.deepEqual(result('슈퍼싱글').items, []);
  assert.deepEqual(
    [...new Set(result('슈퍼싱글').variants.map(({ item }) => item.id))].sort(),
    ['bed-frame', 'mattress']
  );

  // 보고서의 나머지 검색어 분류 검증
  for (const query of [
    '스타일러',
    '전자레인지',
    '책',
    '책상',
    '침대 프레임',
    '매트리스',
  ]) {
    assert.ok(result(query).variants.length > 0, query);
  }
  for (const query of [
    '유모차',
    '아기침대',
    '아기 침대',
    '행거',
    '캐리어',
    '자전거',
    '러닝머신',
    '화분',
    '전신거울',
    '컴퓨터 본체',
    '모니터',
  ]) {
    assert.ok(result(query).items.length > 0, query);
    assert.equal(result(query).variants.length, 0, query);
  }
  assert.deepEqual(result('카시트'), {
    items: [],
    variants: [],
    alternatives: [],
  });
});

test('새로 추가한 품목과 플라스틱 상자를 이름과 별칭으로 찾는다', () => {
  const itemIds = query =>
    searchCatalog(MOVING_DATA, query).items.map(({ id }) => id);
  assert.deepEqual(
    ['캣타워', '정수기', '2층침대', '카펫', '장독', '돌침대'].map(itemIds),
    [
      ['cat-tower'],
      ['water-purifier'],
      ['bunk-bed'],
      ['rug'],
      ['crock'],
      ['stone-bed'],
    ]
  );
  assert.deepEqual(
    ['리빙박스', '이사 바구니'].map(query =>
      searchCatalog(MOVING_DATA, query).variants.map(
        ({ variant }) => variant.id
      )
    ),
    [['living-box-65', 'living-box-130'], ['crate-large']]
  );
});

test('통으로 나눠 옮기는 세트는 통 폭의 합이 세트 폭과 같다', () => {
  const sets = ALL.filter(({ movesInParts }) => movesInParts);
  assert.ok(sets.length > 0);
  for (const { id, size, parts } of sets)
    assert.equal(
      parts.reduce((sum, part) => sum + part.size.widthMm * part.quantity, 0),
      size.widthMm,
      id
    );
});

test('국내 가구·가전 브랜드는 영문과 흔한 다른 표기로도 찾는다', () => {
  const brandsOf = query => [
    ...new Set(
      searchCatalog(MOVING_DATA, query).variants.map(
        ({ variant }) => variant.brand
      )
    ),
  ];
  assert.deepEqual(
    [
      '에쎄 소파',
      '에사소파',
      'ESSA',
      'jakomo',
      '한샘 침대',
      'iloom 책상',
      'LIVART 식탁',
      'sidiz',
      '딤채',
    ].map(brandsOf),
    [
      ['에싸'],
      ['에싸'],
      ['에싸'],
      ['자코모'],
      ['한샘'],
      ['일룸'],
      ['리바트'],
      ['시디즈'],
      ['딤채'],
    ]
  );
});

test('이사할 때 흔히 찾는 짐은 카드가 나오거나 어떻게 옮길지 안내한다', () => {
  const groups = {
    card: [
      ...['소파', '의자', '책상', '식탁', '침대', '서랍장', '거실장', 'TV장'],
      ...['책장', '옷장', '협탁', '신발장', '선반', '트롤리', '테이블'],
      ...['수납장', '틈새 수납장', '벽선반', '콘솔', '수납 벤치', '아일랜드'],
      ...['냉장고', '세탁기', '건조기', '에어컨', 'TV', '이동형 TV'],
      ...['공기청정기', '제습기', '오븐', '전자레인지', '식기세척기'],
      ...['선풍기', '데스크탑', '모니터', '프로젝터 스크린', '오디오'],
      ...['스피커', '히터', '프린터', '붙박이장', '리빙박스', '행거', '거울'],
      ...['쿠션', '러그', '매트', '플로어 조명', '블랭킷', '침구', '피아노'],
      ...['운동기구', '그림', '포스터', '블라인드', '파티션', '휴지통'],
      ...['악기', '반려동물 용품', '행거랙', '카페 테이블', '카페 의자'],
      ...['카운터', '진열대', '진열 테이블', '쇼케이스', '바 스툴'],
      ...['소형 식물', '대형 식물', '행잉 플랜트', '선인장', '다육'],
      ...['올리브', '구아바', '몬스테라', '벤자민', '떡갈고무나무'],
      ...['아레카야자', '극락조', '쉐프렐라', '밍아랄리아', '유칼립투스'],
      ...['산세베리아', '켄차야자', '테이블야자', '칼라테아'],
      ...['보스턴고사리', '페페로미아', '아라우카리아', '고무나무'],
      ...['버건디 고무나무', '드라세나 마지나타'],
    ],
    boxed: [
      ...['프로젝터', '가습기', '밥솥', '턴테이블', '커피머신', '토스터'],
      ...['전기포트', '랩탑', '노트북', '태블릿', '게임기', '트레이'],
      ...['오거나이저', '디바이더', '시계', '오브제', '모빌', '화병', '커튼'],
      ...['주방 보조용품', '멀티탭', '모니터암', '안전용품', '팬던트 조명'],
      ...['데스크 스탠드', '테이블 조명', '무드등', '디퓨저', '도서'],
      ...['매거진', '취미용품', '그릇', '식기', '컵', '글라스웨어', '수저'],
      ...['포크', '커틀러리', '주방도구', '커피웨어', '티웨어'],
      ...['테이블 액세서리', '테이블매트', '식탁보'],
    ],
    installed: [
      ...['실링팬', '싱크대', '주방 하부장', '주방 상부장', '시스템 테이블'],
      ...['양변기', '세면대', '욕조', '샤워부스', '계단', '천장 조명'],
      '벽 조명',
    ],
  };
  const guide = query => {
    const hint = findPackingHint(query);
    if (hint) return hint;
    const { items, variants } = searchCatalog(MOVING_DATA, query);
    return items.length + variants.length > 0 ? 'card' : null;
  };
  const wrong = Object.entries(groups).flatMap(([expected, queries]) =>
    queries
      .filter(query => guide(query) !== expected)
      .map(query => `${query}: ${guide(query)}`)
  );
  assert.deepEqual(wrong, []);
});

test('이름이 비슷해도 카드가 있는 짐은 박스에 담으라고 안내하지 않는다', () => {
  for (const query of [
    '식기세척기',
    '룸 디바이더',
    '프로젝터 스크린',
    '블라인드',
    '사이드 테이블',
    '스탠드 조명',
  ])
    assert.equal(findPackingHint(query), null, query);
});
