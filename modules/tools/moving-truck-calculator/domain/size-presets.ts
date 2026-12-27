import type { ItemSize } from './types.ts';

export interface ItemSizePreset {
  id: string;
  label: string;
  size: ItemSize;
  isDefault?: boolean;
}

const size = (
  widthMm: number,
  depthMm: number,
  heightMm: number
): ItemSize => ({
  widthMm,
  depthMm,
  heightMm,
});

/**
 * 제조사 확인 규격이 아니므로 사용자가 골라 바로 수정할 수 있는 참고 크기다.
 * domain/items.ts의 출처 기반 ItemVariant와 분리해 관리한다.
 */
export const ITEM_SIZE_PRESETS: Readonly<
  Record<string, readonly ItemSizePreset[]>
> = {
  // 거실
  sofa: [
    { id: 'sofa-50', label: '50cm 스툴', size: size(500, 500, 420) },
    { id: 'sofa-90', label: '90cm 1인용', size: size(900, 850, 820) },
    { id: 'sofa-150', label: '150cm 2인용', size: size(1500, 880, 820) },
    {
      id: 'sofa-200',
      label: '200cm 3인용',
      size: size(2000, 920, 830),
      isDefault: true,
    },
    { id: 'sofa-250', label: '250cm 3.5인용', size: size(2500, 950, 830) },
    { id: 'sofa-300', label: '300cm 4인용', size: size(3000, 980, 840) },
    { id: 'sofa-350', label: '350cm 카우치', size: size(3500, 1650, 840) },
    { id: 'sofa-400', label: '400cm 초대형', size: size(4000, 1700, 850) },
  ],
  'coffee-table': [
    { id: 'coffee-table-100', label: '100cm 소형', size: size(1000, 550, 400) },
    {
      id: 'coffee-table-120',
      label: '120cm 표준',
      size: size(1200, 600, 400),
      isDefault: true,
    },
    { id: 'coffee-table-140', label: '140cm 중형', size: size(1400, 650, 400) },
    { id: 'coffee-table-160', label: '160cm', size: size(1600, 700, 400) },
    { id: 'coffee-table-180', label: '180cm 대형', size: size(1800, 750, 400) },
    { id: 'coffee-table-200', label: '200cm', size: size(2000, 800, 400) },
    {
      id: 'coffee-table-240',
      label: '240cm 와이드',
      size: size(2400, 850, 400),
    },
    { id: 'coffee-table-260', label: '260cm 특대', size: size(2600, 900, 400) },
  ],
  'tv-stand': [
    { id: 'tv-stand-120', label: '120cm', size: size(1200, 400, 420) },
    { id: 'tv-stand-150', label: '150cm', size: size(1500, 400, 420) },
    {
      id: 'tv-stand-180',
      label: '180cm 표준',
      size: size(1800, 420, 420),
      isDefault: true,
    },
    { id: 'tv-stand-200', label: '200cm', size: size(2000, 420, 450) },
    { id: 'tv-stand-240', label: '240cm', size: size(2400, 450, 450) },
  ],

  // 안방
  'bed-frame': [
    { id: 'bed-frame-ss', label: '슈퍼싱글', size: size(1160, 2080, 950) },
    { id: 'bed-frame-dd', label: '더블', size: size(1460, 2080, 950) },
    {
      id: 'bed-frame-q',
      label: '퀸',
      size: size(1600, 2090, 1000),
      isDefault: true,
    },
    { id: 'bed-frame-k', label: '킹', size: size(1750, 2150, 1000) },
    { id: 'bed-frame-lk', label: '라지킹', size: size(1900, 2150, 1000) },
  ],
  'drawer-chest': [
    { id: 'drawer-3-80', label: '3단 80cm', size: size(800, 450, 750) },
    { id: 'drawer-4-80', label: '4단 80cm', size: size(800, 450, 950) },
    { id: 'drawer-5-80', label: '5단 80cm', size: size(800, 450, 1150) },
    {
      id: 'drawer-wide-120',
      label: '와이드 120cm',
      size: size(1200, 450, 800),
      isDefault: true,
    },
    {
      id: 'drawer-wide-160',
      label: '와이드 160cm',
      size: size(1600, 450, 800),
    },
  ],
  'dressing-table': [
    { id: 'dressing-60', label: '60cm 소형', size: size(600, 420, 750) },
    {
      id: 'dressing-80',
      label: '80cm 표준',
      size: size(800, 450, 750),
      isDefault: true,
    },
    { id: 'dressing-100', label: '100cm 중형', size: size(1000, 450, 750) },
    { id: 'dressing-120', label: '120cm 와이드', size: size(1200, 480, 750) },
    {
      id: 'dressing-mirror-100',
      label: '거울 포함 100cm',
      size: size(1000, 450, 1400),
    },
  ],
  nightstand: [
    { id: 'nightstand-40', label: '40cm 소형', size: size(400, 380, 500) },
    {
      id: 'nightstand-50',
      label: '50cm 표준',
      size: size(500, 400, 550),
      isDefault: true,
    },
    { id: 'nightstand-60', label: '60cm 대형', size: size(600, 450, 600) },
  ],
  'full-length-mirror': [
    { id: 'mirror-40', label: '40cm 슬림', size: size(400, 50, 1600) },
    {
      id: 'mirror-50',
      label: '50cm 표준',
      size: size(500, 50, 1650),
      isDefault: true,
    },
    { id: 'mirror-60', label: '60cm 와이드', size: size(600, 50, 1700) },
    { id: 'mirror-80', label: '80cm 대형', size: size(800, 60, 1800) },
  ],

  // 작은방
  desk: [
    { id: 'desk-80', label: '80cm', size: size(800, 500, 730) },
    { id: 'desk-100', label: '100cm', size: size(1000, 600, 730) },
    {
      id: 'desk-120',
      label: '120cm 표준',
      size: size(1200, 600, 730),
      isDefault: true,
    },
    { id: 'desk-140', label: '140cm', size: size(1400, 700, 730) },
    { id: 'desk-160', label: '160cm', size: size(1600, 750, 730) },
    { id: 'desk-180', label: '180cm', size: size(1800, 800, 730) },
  ],
  'office-chair': [
    { id: 'office-chair-s', label: '소형', size: size(550, 550, 880) },
    {
      id: 'office-chair-m',
      label: '일반형',
      size: size(640, 640, 1020),
      isDefault: true,
    },
    {
      id: 'office-chair-head',
      label: '헤드레스트형',
      size: size(680, 680, 1220),
    },
    {
      id: 'office-chair-gaming',
      label: '게이밍·대형',
      size: size(700, 700, 1300),
    },
  ],
  bookcase: [
    { id: 'bookcase-2-80', label: '2단 80cm', size: size(800, 300, 800) },
    { id: 'bookcase-3-80', label: '3단 80cm', size: size(800, 300, 1180) },
    {
      id: 'bookcase-5-80',
      label: '5단 80cm',
      size: size(800, 300, 1900),
      isDefault: true,
    },
    { id: 'bookcase-5-120', label: '5단 120cm', size: size(1200, 300, 1900) },
    { id: 'bookcase-6-120', label: '6단 120cm', size: size(1200, 300, 2200) },
  ],
  'desktop-computer': [
    { id: 'pc-mini', label: '미니타워', size: size(200, 400, 380) },
    {
      id: 'pc-mid',
      label: '미들타워',
      size: size(220, 450, 470),
      isDefault: true,
    },
    { id: 'pc-big', label: '빅타워', size: size(250, 520, 550) },
  ],
  monitor: [
    { id: 'monitor-24', label: '24인치', size: size(540, 200, 420) },
    {
      id: 'monitor-27',
      label: '27인치',
      size: size(615, 220, 460),
      isDefault: true,
    },
    { id: 'monitor-32', label: '32인치', size: size(720, 250, 520) },
    { id: 'monitor-34', label: '34인치 와이드', size: size(815, 250, 460) },
  ],
  'clothes-rack': [
    { id: 'rack-1-80', label: '1단 80cm', size: size(800, 450, 1600) },
    {
      id: 'rack-1-120',
      label: '1단 120cm',
      size: size(1200, 450, 1650),
      isDefault: true,
    },
    { id: 'rack-2-120', label: '2단 120cm', size: size(1200, 500, 1800) },
    { id: 'rack-sys-150', label: '시스템 150cm', size: size(1500, 500, 2000) },
  ],
  closet: [
    { id: 'closet-1-60', label: '1문 60cm', size: size(600, 580, 1900) },
    {
      id: 'closet-2-80',
      label: '2문 80cm',
      size: size(800, 580, 1950),
      isDefault: true,
    },
    { id: 'closet-2-100', label: '2문 100cm', size: size(1000, 600, 2000) },
    { id: 'closet-3-120', label: '3문 120cm', size: size(1200, 600, 2000) },
  ],

  // 아이방
  crib: [
    { id: 'crib-100', label: '소형 100cm', size: size(1000, 650, 900) },
    {
      id: 'crib-125',
      label: '표준 125cm',
      size: size(1250, 700, 950),
      isDefault: true,
    },
    { id: 'crib-145', label: '데이베드형 145cm', size: size(1450, 780, 950) },
  ],
  'kids-desk': [
    { id: 'kids-desk-60', label: '소형 60cm', size: size(600, 450, 500) },
    {
      id: 'kids-desk-80',
      label: '표준 80cm',
      size: size(800, 550, 550),
      isDefault: true,
    },
    { id: 'kids-desk-120', label: '2인용 120cm', size: size(1200, 600, 550) },
  ],
  'kids-chair': [
    {
      id: 'kids-chair-basic',
      label: '유아 의자',
      size: size(350, 350, 550),
      isDefault: true,
    },
    { id: 'kids-chair-high', label: '하이체어', size: size(520, 580, 850) },
  ],
  'toy-organizer': [
    { id: 'toy-2-80', label: '2단 80cm', size: size(800, 350, 650) },
    {
      id: 'toy-3-80',
      label: '3단 80cm',
      size: size(800, 350, 850),
      isDefault: true,
    },
    { id: 'toy-3-120', label: '3단 120cm', size: size(1200, 380, 900) },
    { id: 'toy-4-120', label: '4단 120cm', size: size(1200, 380, 1150) },
  ],
  'play-mat': [
    { id: 'play-mat-s', label: '폴더 접음(소)', size: size(1400, 500, 160) },
    {
      id: 'play-mat-l',
      label: '폴더 접음(대)',
      size: size(1400, 600, 200),
      isDefault: true,
    },
    { id: 'play-mat-roll', label: '롤매트 말음', size: size(1400, 350, 350) },
  ],
  stroller: [
    { id: 'stroller-s', label: '휴대용(접음)', size: size(450, 250, 550) },
    {
      id: 'stroller-m',
      label: '절충형(접음)',
      size: size(550, 350, 750),
      isDefault: true,
    },
    { id: 'stroller-l', label: '디럭스(접음)', size: size(620, 450, 900) },
  ],

  // 주방
  'dining-table': [
    { id: 'dining-80', label: '2인 80cm', size: size(800, 750, 740) },
    { id: 'dining-120', label: '4인 120cm', size: size(1200, 750, 740) },
    {
      id: 'dining-140',
      label: '4인 140cm',
      size: size(1400, 800, 740),
      isDefault: true,
    },
    { id: 'dining-160', label: '4~6인 160cm', size: size(1600, 850, 740) },
    { id: 'dining-180', label: '6인 180cm', size: size(1800, 850, 740) },
    { id: 'dining-220', label: '6~8인 220cm', size: size(2200, 950, 740) },
  ],
  'kitchen-cabinet': [
    { id: 'kcab-60', label: '렌지대 60cm', size: size(600, 450, 1200) },
    {
      id: 'kcab-island-80',
      label: '아일랜드 80cm',
      size: size(800, 500, 850),
      isDefault: true,
    },
    { id: 'kcab-bar-120', label: '홈바 120cm', size: size(1200, 500, 900) },
    { id: 'kcab-tall-80', label: '키큰장 80cm', size: size(800, 500, 1850) },
  ],

  // 세탁실
  'drying-rack': [
    {
      id: 'dry-fold-m',
      label: '접음(일반)',
      size: size(650, 120, 1050),
      isDefault: true,
    },
    { id: 'dry-fold-l', label: '접음(대형)', size: size(750, 150, 1250) },
    { id: 'dry-open', label: '펼친 상태', size: size(1500, 650, 1100) },
  ],

  // 베란다
  shelf: [
    { id: 'shelf-3-60', label: '3단 60cm', size: size(600, 350, 900) },
    {
      id: 'shelf-4-90',
      label: '4단 90cm',
      size: size(900, 400, 1500),
      isDefault: true,
    },
    { id: 'shelf-5-90', label: '5단 90cm', size: size(900, 450, 1800) },
    { id: 'shelf-5-120', label: '5단 120cm', size: size(1200, 450, 1800) },
  ],
  bicycle: [
    { id: 'bike-fold', label: '접이식(접음)', size: size(800, 400, 650) },
    { id: 'bike-kids', label: '아동용', size: size(1300, 500, 800) },
    {
      id: 'bike-adult',
      label: '성인용',
      size: size(1750, 600, 1050),
      isDefault: true,
    },
  ],
  'camping-box': [
    {
      id: 'camp-50',
      label: '50L',
      size: size(530, 370, 340),
      isDefault: true,
    },
    { id: 'camp-70', label: '70L', size: size(640, 400, 370) },
    { id: 'camp-100', label: '100L', size: size(780, 400, 390) },
  ],
  'flower-pot': [
    { id: 'pot-s', label: '소형', size: size(250, 250, 400) },
    {
      id: 'pot-m',
      label: '중형',
      size: size(350, 350, 800),
      isDefault: true,
    },
    { id: 'pot-l', label: '대형 관엽', size: size(450, 450, 1400) },
  ],

  // 기타
  piano: [
    {
      id: 'piano-digital',
      label: '디지털 피아노',
      size: size(1370, 420, 840),
      isDefault: true,
    },
    {
      id: 'piano-upright',
      label: '업라이트 피아노',
      size: size(1520, 630, 1250),
    },
  ],
  treadmill: [
    { id: 'treadmill-pad', label: '워킹패드', size: size(1450, 650, 150) },
    {
      id: 'treadmill-fold',
      label: '가정용 접이식',
      size: size(900, 750, 1500),
      isDefault: true,
    },
    {
      id: 'treadmill-std',
      label: '가정용 일반',
      size: size(1700, 800, 1350),
    },
  ],
  'exercise-bike': [
    { id: 'exbike-fold', label: '접이식(접음)', size: size(500, 450, 1300) },
    {
      id: 'exbike-std',
      label: '입식 일반',
      size: size(950, 520, 1250),
      isDefault: true,
    },
    { id: 'exbike-spin', label: '스핀바이크', size: size(1150, 550, 1150) },
  ],
  suitcase: [
    { id: 'suitcase-20', label: '기내용 20인치', size: size(380, 240, 550) },
    {
      id: 'suitcase-24',
      label: '화물용 24인치',
      size: size(440, 270, 660),
      isDefault: true,
    },
    { id: 'suitcase-28', label: '대형 28인치', size: size(510, 310, 760) },
  ],
  safe: [
    {
      id: 'safe-s',
      label: '소형',
      size: size(380, 350, 420),
      isDefault: true,
    },
    { id: 'safe-m', label: '중형', size: size(450, 450, 620) },
    { id: 'safe-l', label: '대형', size: size(550, 520, 900) },
  ],
  // 출처를 확인하지 못해 참고 크기로만 두는 품목
  rug: [
    { id: 'rug-160', label: '폭 160cm(말음)', size: size(1600, 180, 180) },
    {
      id: 'rug-170',
      label: '폭 170cm(말음)',
      size: size(1720, 200, 200),
      isDefault: true,
    },
    { id: 'rug-200', label: '폭 200cm(말음)', size: size(2020, 230, 230) },
  ],
  'cat-tower': [
    { id: 'cat-tower-s', label: '소형', size: size(500, 400, 1200) },
    {
      id: 'cat-tower-m',
      label: '5단',
      size: size(840, 480, 1800),
      isDefault: true,
    },
  ],
  'bedding-bundle': [
    {
      id: 'bedding-bundle-m',
      label: '이불 한 채',
      size: size(900, 600, 500),
      isDefault: true,
    },
  ],
  'water-purifier': [
    {
      id: 'water-purifier-slim',
      label: '슬림형',
      size: size(168, 400, 398),
      isDefault: true,
    },
  ],
  'gas-range': [
    {
      id: 'gas-range-3',
      label: '3구',
      size: size(596, 532, 250),
      isDefault: true,
    },
  ],
  crock: [
    { id: 'crock-s', label: '소형', size: size(300, 300, 350) },
    {
      id: 'crock-m',
      label: '중형',
      size: size(400, 400, 500),
      isDefault: true,
    },
    { id: 'crock-l', label: '대형', size: size(550, 550, 700) },
  ],
  'golf-bag': [
    {
      id: 'golf-bag-caddie',
      label: '캐디백',
      size: size(350, 300, 1250),
      isDefault: true,
    },
  ],
  'console-table': [
    { id: 'console-80', label: '폭 80cm', size: size(800, 300, 750) },
    {
      id: 'console-120',
      label: '폭 120cm',
      size: size(1200, 350, 800),
      isDefault: true,
    },
  ],
  'display-table': [
    {
      id: 'display-table-120',
      label: '폭 120cm',
      size: size(1200, 600, 750),
      isDefault: true,
    },
    { id: 'display-table-150', label: '폭 150cm', size: size(1500, 700, 750) },
  ],
  'slim-cabinet': [
    { id: 'slim-cabinet-15', label: '폭 15cm', size: size(150, 450, 900) },
    {
      id: 'slim-cabinet-20',
      label: '폭 20cm',
      size: size(200, 450, 1000),
      isDefault: true,
    },
    { id: 'slim-cabinet-30', label: '폭 30cm', size: size(300, 450, 1200) },
  ],
  'shop-counter': [
    {
      id: 'shop-counter-120',
      label: '폭 120cm',
      size: size(1200, 600, 1000),
      isDefault: true,
    },
    { id: 'shop-counter-180', label: '폭 180cm', size: size(1800, 600, 1000) },
  ],
  'display-rack': [
    {
      id: 'display-rack-90',
      label: '4단 90cm',
      size: size(900, 450, 1500),
      isDefault: true,
    },
    { id: 'display-rack-120', label: '5단 120cm', size: size(1200, 450, 1800) },
  ],
  heater: [
    {
      id: 'heater-radiator',
      label: '라디에이터',
      size: size(600, 250, 650),
      isDefault: true,
    },
    { id: 'heater-stand', label: '스탠드형', size: size(400, 350, 900) },
  ],
  'projector-screen': [
    { id: 'screen-80', label: '80인치(접음)', size: size(1950, 150, 150) },
    {
      id: 'screen-100',
      label: '100인치(접음)',
      size: size(2400, 150, 150),
      isDefault: true,
    },
  ],
  speaker: [
    {
      id: 'speaker-bookshelf',
      label: '책상·선반용 한 개',
      size: size(200, 280, 350),
      isDefault: true,
    },
    {
      id: 'speaker-tower',
      label: '바닥에 세우는 한 개',
      size: size(250, 350, 1000),
    },
    { id: 'speaker-bar', label: '사운드바', size: size(1000, 120, 80) },
  ],
  printer: [
    { id: 'printer-inkjet', label: '가정용 잉크젯', size: size(450, 380, 200) },
    {
      id: 'printer-laser',
      label: '레이저 복합기',
      size: size(410, 400, 320),
      isDefault: true,
    },
  ],
  'window-blind': [
    { id: 'blind-100', label: '폭 100cm(말음)', size: size(1000, 100, 100) },
    {
      id: 'blind-150',
      label: '폭 150cm(말음)',
      size: size(1500, 100, 100),
      isDefault: true,
    },
    { id: 'blind-200', label: '폭 200cm(말음)', size: size(2000, 120, 120) },
  ],
  partition: [
    {
      id: 'partition-3',
      label: '3폭(접음)',
      size: size(450, 100, 1800),
      isDefault: true,
    },
    { id: 'partition-4', label: '4폭(접음)', size: size(450, 130, 1800) },
  ],
  'instrument-case': [
    {
      id: 'instrument-violin',
      label: '바이올린(세움)',
      size: size(280, 130, 800),
    },
    {
      id: 'instrument-guitar',
      label: '기타(세움)',
      size: size(400, 150, 1100),
      isDefault: true,
    },
    { id: 'instrument-cello', label: '첼로(세움)', size: size(480, 300, 1350) },
  ],
  'pet-house': [
    { id: 'pet-house-s', label: '소형', size: size(450, 400, 400) },
    {
      id: 'pet-house-m',
      label: '중형',
      size: size(600, 500, 550),
      isDefault: true,
    },
    { id: 'pet-house-l', label: '대형', size: size(900, 700, 800) },
  ],
};

export function getSizePresets(
  itemId: string | null
): readonly ItemSizePreset[] {
  if (!itemId) return [];
  return ITEM_SIZE_PRESETS[itemId] ?? [];
}

export function getDefaultSizePreset(
  itemId: string | null
): ItemSizePreset | null {
  const presets = getSizePresets(itemId);
  if (presets.length === 0) return null;
  return presets.find(preset => preset.isDefault) ?? presets[0];
}
