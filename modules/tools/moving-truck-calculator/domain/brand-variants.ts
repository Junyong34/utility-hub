import { modelExample } from './model-example.ts';
import type { ItemVariant } from './types.ts';

const CHECKED_ON = '2026-12-25';

const LG = 'https://www.lge.co.kr/product';
const SAMSUNG = 'https://www.samsung.com/sec/support/model';
const DIMCHAE = 'https://www.winiadimchae.com/product/x';
const JAKOMO = 'https://www.jakomo.co.kr/goods/goods_view.php?goodsNo=';
const ESSA = 'https://www.essasofa.co.kr/goods/goods_view.php?goodsNo=';
const HANSSEM = 'https://store.hanssem.com/goods';
const ILOOM = 'https://www.iloom.com/product/detail.do?productCd=';
const LIVART = 'https://livart.bx-smart-kiosk.com/livart_m/productInfo.do';
const SIDIZ = 'https://kr.sidiz.com/products';

function product(
  id: string,
  label: string,
  model: string,
  [widthMm, depthMm, heightMm]: [number, number, number],
  url: string,
  extra: { note?: string; keywords?: string[] } = {}
): ItemVariant {
  return modelExample({
    id,
    label,
    model,
    size: { widthMm, depthMm, heightMm },
    url,
    checkedOn: CHECKED_ON,
    ...extra,
  });
}

/**
 * 국내에서 많이 찾는 가전·가구 브랜드의 제품. 품목의 기존 규격 뒤에 붙는다.
 * 크기는 [가로, 깊이, 높이]mm이고 제조사 페이지에서 확인했다.
 */
export const BRAND_VARIANTS: Record<string, ItemVariant[]> = {
  sofa: [
    product(
      'sofa-jakomo-benny',
      '4인용',
      '자코모 베니',
      [2950, 1100, 920],
      `${JAKOMO}1000947817`,
      { note: '스툴은 뺀 크기예요.' }
    ),
    product(
      'sofa-jakomo-bros',
      '4인용',
      '자코모 브로스',
      [3070, 1080, 930],
      `${JAKOMO}945770`,
      { note: '스툴은 뺀 크기예요.' }
    ),
    product(
      'sofa-jakomo-basto',
      '3.5인용',
      '자코모 바스토',
      [2650, 1000, 920],
      `${JAKOMO}1000951124`,
      { note: '스툴은 뺀 크기예요.' }
    ),
    product(
      'sofa-jakomo-flex',
      '3인용',
      '자코모 플렉스',
      [2040, 920, 850],
      `${JAKOMO}1000947355`,
      { note: '스툴은 뺀 크기예요.' }
    ),
    product(
      'sofa-essa-bark',
      '4인용, 낮은 등받이',
      '에싸 바크',
      [2980, 980, 680],
      `${ESSA}1000010988`,
      { note: '스툴은 뺀 크기예요.' }
    ),
    product(
      'sofa-essa-breathe',
      '4인용',
      '에싸 브리드 컴팩트',
      [2900, 1150, 970],
      `${ESSA}1000009928`,
      { note: '스툴은 뺀 크기예요.' }
    ),
    product(
      'sofa-essa-oahu',
      '4인용',
      '에싸 오아후',
      [3280, 1220, 970],
      `${ESSA}1000006553`,
      { note: '팔걸이를 펼치면 폭이 384cm예요. 스툴은 뺀 크기예요.' }
    ),
    product(
      'sofa-essa-trium',
      '4인용',
      '에싸 트리움',
      [3200, 1170, 970],
      `${ESSA}1000009944`,
      { note: '스툴은 뺀 크기예요.' }
    ),
    product(
      'sofa-essa-havana',
      '3.5인용, 낮은 등받이',
      '에싸 하바나',
      [2700, 1160, 670],
      `${ESSA}1000012048`,
      { note: '스툴은 뺀 크기예요.' }
    ),
    product(
      'sofa-essa-cortina',
      '3인용, 낮은 등받이',
      '에싸 코르티나',
      [2100, 980, 700],
      `${ESSA}1000010750`,
      { note: '스툴은 뺀 크기예요.' }
    ),
    product(
      'sofa-hanssem-emma-4',
      '4인용',
      '한샘 엠마 컴포트',
      [2680, 950, 890],
      `${HANSSEM}/799220`
    ),
    product(
      'sofa-hanssem-emma-3',
      '3인용',
      '한샘 엠마 컴포트',
      [2000, 950, 890],
      `${HANSSEM}/799220`
    ),
    product(
      'sofa-iloom-vancouver-4',
      '4인용',
      '일룸 밴쿠버',
      [2880, 890, 820],
      `${ILOOM}HCS884`
    ),
    product(
      'sofa-iloom-vancouver-3',
      '3인용',
      '일룸 밴쿠버',
      [2140, 890, 820],
      `${ILOOM}HCS883`
    ),
    product(
      'sofa-livart-moreseat-4',
      '4인용',
      '리바트 모어시트',
      [2770, 1010, 870],
      `${LIVART}?prefitem=11666&ctrefitem=1&mcrefitem=1`
    ),
    product(
      'sofa-livart-moreseat-3',
      '3인용',
      '리바트 모어시트',
      [2260, 1010, 870],
      `${LIVART}?prefitem=11666&ctrefitem=1&mcrefitem=1`
    ),
    product(
      'sofa-livart-pleats-4',
      '4인용, 낮은 등받이',
      '리바트 플리츠',
      [3000, 930, 700],
      `${LIVART}?prefitem=11649&ctrefitem=1&mcrefitem=1`
    ),
    product(
      'sofa-livart-arbe-3',
      '3인용',
      '리바트 아르베',
      [2140, 960, 780],
      `${LIVART}?prefitem=11214&ctrefitem=1&mcrefitem=1`
    ),
    product(
      'sofa-livart-camoa-4',
      '4인용 리클라이너',
      '리바트 카모아',
      [2950, 1125, 760],
      `${LIVART}?prefitem=11539&ctrefitem=1&mcrefitem=1`
    ),
  ],
  tv: [
    product(
      'tv-65-lg-stand',
      '65형, 스탠드 포함',
      'LG OLED65C5ENA',
      [1441, 230, 880],
      `${LG}/tvs/oled65c5ena-stand`,
      { note: '올레드 TV예요. 포장한 크기가 아니에요.', keywords: ['올레드'] }
    ),
    product(
      'tv-77-lg',
      '77형, 스탠드 제외',
      'LG OLED77B6BNA',
      [1719, 51, 989],
      `${LG}/tvs/oled77b6bna-stand`,
      { note: '올레드 TV예요. 포장한 크기가 아니에요.', keywords: ['올레드'] }
    ),
    product(
      'tv-77-lg-stand',
      '77형, 스탠드 포함',
      'LG OLED77B6BNA',
      [1719, 268, 1057],
      `${LG}/tvs/oled77b6bna-stand`,
      { note: '올레드 TV예요. 포장한 크기가 아니에요.', keywords: ['올레드'] }
    ),
    product(
      'tv-27-samsung-moving',
      '27형, 이동식 스탠드 포함',
      '삼성 무빙스타일 KU27LSFM7AXXKR',
      [629, 409, 1273],
      `${SAMSUNG}/KU27LSFM7AXXKR/`,
      { note: '소수점은 올렸어요.', keywords: ['이동식 TV'] }
    ),
  ],
  'tv-stand': [
    product(
      'tv-stand-iloom-rota',
      '폭 220cm',
      '일룸 로타',
      [2200, 433, 338],
      `${ILOOM}HP62Y222E`
    ),
    product(
      'tv-stand-livart-force',
      '폭 211cm',
      '리바트 포스',
      [2110, 398, 495],
      `${LIVART}?prefitem=11393&ctrefitem=1&mcrefitem=3`
    ),
    product(
      'tv-stand-livart-elysian',
      '폭 209cm',
      '리바트 엘리시안',
      [2087, 395, 485],
      `${LIVART}?prefitem=93&ctrefitem=1&mcrefitem=3`
    ),
  ],
  'air-purifier': [
    product(
      'air-purifier-lg-360-m7',
      '원통형, 높이 110cm',
      'LG 퓨리케어 360˚ M7 AS356NSMAM',
      [377, 377, 1100],
      `${LG}/air-purifier/as356nsmam`,
      {
        note: '무빙휠이 있는 세트 제품이에요. 크기에 무빙휠이 들어 있는지는 확인하지 못했어요.',
      }
    ),
    product(
      'air-purifier-lg-360-hit',
      '원통형, 높이 51cm',
      'LG 퓨리케어 360˚ Hit AS186HWWA',
      [315, 315, 511],
      `${LG}/air-purifier/as186hwwa`
    ),
    product(
      'air-purifier-samsung-tall',
      '높이 107cm',
      '삼성 AP90H10163EDD',
      [320, 320, 1070],
      `${SAMSUNG}/AP90H10163EDD/`
    ),
    product(
      'air-purifier-samsung',
      '높이 78cm',
      '삼성 AP70F06103RVD',
      [360, 318, 783],
      `${SAMSUNG}/AP70F06103RVD/`
    ),
  ],
  dehumidifier: [
    product(
      'dehumidifier-samsung',
      '높이 65cm',
      '삼성 AY18CG7500GGD',
      [420, 220, 652],
      `${SAMSUNG}/AY18CG7500GGD/`
    ),
  ],
  'cordless-vacuum': [
    product(
      'cordless-vacuum-lg-a9',
      '높이 110cm',
      'LG 코드제로 A9 AI958WA',
      [300, 245, 1100],
      `${LG}/vacuum-cleaners/ai958wa`
    ),
    product(
      'cordless-vacuum-lg-a7',
      '높이 112cm',
      'LG 코드제로 A7 A720HC',
      [250, 260, 1120],
      `${LG}/vacuum-cleaners/a720hc`
    ),
  ],
  'bed-frame': [
    product(
      'bed-frame-hanssem-poem-qk',
      '퀸·킹 겸용, 조립 상태',
      '한샘 포엠 호텔침대',
      [1650, 2147, 912],
      `${HANSSEM}/724128`
    ),
    product(
      'bed-frame-hanssem-poem-ss',
      '슈퍼싱글, 조립 상태',
      '한샘 포엠 호텔침대',
      [1160, 2147, 912],
      `${HANSSEM}/724128`
    ),
    product(
      'bed-frame-iloom-basel-q',
      '퀸, 조립 상태',
      '일룸 바젤',
      [1541, 2170, 1101],
      `${ILOOM}HBA501501`
    ),
    product(
      'bed-frame-livart-rev-lk',
      '라지킹, 조립 상태',
      '리바트 레브',
      [1740, 2227, 1050],
      `${LIVART}?prefitem=112&ctrefitem=1&mcrefitem=4`
    ),
    product(
      'bed-frame-livart-rev-q',
      '퀸, 조립 상태',
      '리바트 레브',
      [1540, 2154, 1050],
      `${LIVART}?prefitem=112&ctrefitem=1&mcrefitem=4`
    ),
    product(
      'bed-frame-livart-rev-ss',
      '슈퍼싱글, 조립 상태',
      '리바트 레브',
      [1140, 2154, 1050],
      `${LIVART}?prefitem=112&ctrefitem=1&mcrefitem=4`
    ),
  ],
  'drawer-chest': [
    product(
      'drawer-chest-hanssem-poem-3',
      '3단, 폭 80cm',
      '한샘 포엠',
      [800, 500, 758],
      `${HANSSEM}/724128`
    ),
    product(
      'drawer-chest-hanssem-poem-5',
      '5단, 폭 80cm',
      '한샘 포엠',
      [800, 500, 1238],
      `${HANSSEM}/724128`
    ),
    product(
      'drawer-chest-iloom-tonet-4',
      '4단, 폭 80cm',
      '일룸 토넷',
      [800, 516, 1038],
      `${ILOOM}IPP80BW01A`,
      { note: '깊이 51.55cm를 51.6cm로 올렸어요.' }
    ),
    product(
      'drawer-chest-livart-vermilion-3',
      '3단, 폭 80cm',
      '리바트 버밀리온',
      [800, 505, 747],
      `${LIVART}?prefitem=11455&ctrefitem=1&mcrefitem=6`
    ),
    product(
      'drawer-chest-livart-vermilion-wide',
      '와이드, 폭 120cm',
      '리바트 버밀리온',
      [1200, 505, 747],
      `${LIVART}?prefitem=11455&ctrefitem=1&mcrefitem=6`
    ),
    product(
      'drawer-chest-livart-motte-5',
      '5단, 폭 76cm',
      '리바트 모뜨',
      [764, 500, 1173],
      `${LIVART}?prefitem=11663&ctrefitem=1&mcrefitem=6`
    ),
  ],
  'dressing-table': [
    product(
      'dressing-table-hanssem-poem',
      '거울 포함, 폭 80cm',
      '한샘 포엠',
      [796, 500, 1358],
      `${HANSSEM}/724128`
    ),
    product(
      'dressing-table-iloom-miel',
      '수납형, 폭 80cm',
      '일룸 미엘',
      [800, 450, 1086],
      `${ILOOM}HD910841`
    ),
    product(
      'dressing-table-livart-eloi',
      '수납형, 폭 83cm',
      '리바트 엘로이',
      [828, 495, 761],
      `${LIVART}?prefitem=164&ctrefitem=1&mcrefitem=6`
    ),
  ],
  desk: [
    product(
      'desk-iloom-roy-140',
      '폭 140cm',
      '일룸 로이',
      [1400, 740, 719],
      `${ILOOM}HSOD140`
    ),
    product(
      'desk-iloom-roy-set-5',
      '5단 책장 포함, 폭 145cm',
      '일룸 로이 책상세트',
      [1447, 1030, 1706],
      `${ILOOM}HSO145AN`,
      {
        note: '깊이는 87~103cm 가운데 가장 큰 값이에요.',
        keywords: ['책상세트'],
      }
    ),
    product(
      'desk-iloom-roy-set-6',
      '6단 책장 포함, 폭 120cm',
      '일룸 로이 책상세트',
      [1200, 1030, 2038],
      `${ILOOM}HSO126AN`,
      {
        note: '깊이는 87~103cm 가운데 가장 큰 값이에요.',
        keywords: ['책상세트'],
      }
    ),
    product(
      'desk-iloom-linkie-set-4',
      '4단 책장 포함, 폭 120cm',
      '일룸 링키플러스 책상세트',
      [1200, 770, 1800],
      `${ILOOM}HSK124BA`,
      { keywords: ['책상세트'] }
    ),
    product(
      'desk-livart-rudi-set',
      '책장 포함, 폭 120cm',
      '리바트 뉴 루디 책상세트',
      [1200, 750, 1810],
      `${LIVART}?prefitem=173&ctrefitem=1&mcrefitem=7`,
      { keywords: ['책상세트'] }
    ),
    product(
      'desk-livart-koi-140',
      '폭 140cm',
      '리바트 코이',
      [1400, 747, 720],
      `${LIVART}?prefitem=172&ctrefitem=1&mcrefitem=7`
    ),
    product(
      'desk-livart-motion-140',
      '높이 조절, 폭 140cm',
      '리바트 뉴 듀얼 모션데스크',
      [1400, 750, 718],
      `${LIVART}?prefitem=185&ctrefitem=1&mcrefitem=7`,
      {
        note: '가장 낮춘 높이인지는 확인하지 못했어요.',
        keywords: ['모션데스크'],
      }
    ),
    product(
      'desk-livart-objet-120',
      '폭 120cm',
      '리바트 오브제',
      [1200, 700, 730],
      `${LIVART}?prefitem=186&ctrefitem=1&mcrefitem=7`
    ),
  ],
  'office-chair': [
    product(
      'office-chair-sidiz-t50',
      '머리받침 포함',
      '시디즈 T50',
      [680, 640, 1200],
      `${SIDIZ}/t50-2`,
      { note: '좌판과 등받이를 조절했을 때 가장 큰 크기예요.' }
    ),
    product(
      'office-chair-sidiz-t80',
      '머리받침 포함',
      '시디즈 T80',
      [675, 635, 1260],
      `${SIDIZ}/t80`,
      { note: '좌판과 등받이를 조절했을 때 가장 큰 크기예요.' }
    ),
    product(
      'office-chair-sidiz-t20',
      '머리받침 포함',
      '시디즈 T20',
      [660, 605, 1170],
      `${SIDIZ}/t20`,
      { note: '의자 높이를 가장 올린 크기예요.' }
    ),
  ],
  bookcase: [
    product(
      'bookcase-hanssem-sam-5',
      '5단, 폭 80cm',
      '한샘 샘',
      [800, 285, 1959],
      `${HANSSEM}/37963`
    ),
  ],
  closet: [
    product(
      'closet-iloom-taylor',
      '폭 80cm',
      '일룸 테일러 기본장',
      [800, 601, 2000],
      `${ILOOM}IFW0021B`
    ),
    product(
      'closet-iloom-taylor-drawer-2',
      '2단 서랍, 폭 80cm',
      '일룸 테일러 서랍옷장',
      [800, 601, 2000],
      `${ILOOM}IFW0024B`
    ),
    product(
      'closet-iloom-taylor-drawer-3',
      '3단 서랍, 폭 80cm',
      '일룸 테일러 서랍옷장',
      [800, 601, 2000],
      `${ILOOM}IFW0025B`
    ),
  ],
  'window-air-conditioner': [
    product(
      'window-air-conditioner-samsung-w06',
      '높이 75cm, 깊이 29cm',
      '삼성 AW06C7155GWA',
      [402, 288, 750],
      `${SAMSUNG}/AW06C7155GWA/`
    ),
  ],
  refrigerator: [
    product(
      'refrigerator-samsung-rm90',
      '4도어, 높이 183cm',
      '삼성 RM70F90M1ZD',
      [912, 922, 1830],
      `${SAMSUNG}/RM70F90M1ZD/`
    ),
    product(
      'refrigerator-samsung-rs84',
      '양문형, 높이 178cm',
      '삼성 RS84DB5002CW',
      [912, 892, 1780],
      `${SAMSUNG}/RS84DB5002CW/`
    ),
  ],
  'kimchi-refrigerator': [
    product(
      'kimchi-refrigerator-lg-z386',
      '스탠드형, Fit & Max',
      'LG Z386MEE241',
      [697, 696, 1860],
      `${LG}/kimchi-refrigerators/z386mee241`,
      { keywords: ['김치톡톡'] }
    ),
    product(
      'kimchi-refrigerator-lg-z330',
      '스탠드형, 폭 67cm',
      'LG Z330MEEF11',
      [666, 737, 1787],
      `${LG}/kimchi-refrigerators/z330meef11`,
      { keywords: ['김치톡톡'] }
    ),
    product(
      'kimchi-refrigerator-dimchae-221',
      '뚜껑형 221L',
      '딤채 DDLP22ATWNS2',
      [1040, 600, 910],
      `${DIMCHAE}/16/`
    ),
    product(
      'kimchi-refrigerator-dimchae-200',
      '뚜껑형 200L',
      '딤채 뚜껑형 200L',
      [1040, 600, 850],
      `${DIMCHAE}/19/`
    ),
    product(
      'kimchi-refrigerator-dimchae-153',
      '뚜껑형 153L',
      '딤채 뚜껑형 153L',
      [940, 600, 790],
      `${DIMCHAE}/24/`
    ),
    product(
      'kimchi-refrigerator-dimchae-120',
      '뚜껑형 120L',
      '딤채 뚜껑형 120L',
      [690, 580, 850],
      `${DIMCHAE}/26/`
    ),
  ],
  'dining-table': [
    product(
      'dining-table-iloom-morini',
      '폭 170cm',
      '일룸 모리니',
      [1700, 850, 740],
      `${ILOOM}HT70Y17EL`
    ),
    product(
      'dining-table-livart-innis-4',
      '4인용 세라믹',
      '리바트 이니스 내추럴',
      [1600, 900, 750],
      `${LIVART}?prefitem=11395&ctrefitem=1&mcrefitem=2`
    ),
    product(
      'dining-table-livart-innis-6',
      '6인용 세라믹',
      '리바트 이니스 내추럴',
      [1800, 900, 750],
      `${LIVART}?prefitem=11395&ctrefitem=1&mcrefitem=2`
    ),
    product(
      'dining-table-livart-retti-4',
      '4인용',
      '리바트 레티',
      [1410, 810, 752],
      `${LIVART}?prefitem=45&ctrefitem=1&mcrefitem=2`
    ),
    product(
      'dining-table-livart-retti-6',
      '6인용',
      '리바트 레티',
      [1810, 860, 752],
      `${LIVART}?prefitem=45&ctrefitem=1&mcrefitem=2`
    ),
  ],
  'dining-chair': [
    product(
      'dining-chair-livart-innis',
      '1인용',
      '리바트 이니스 내추럴',
      [470, 545, 790],
      `${LIVART}?prefitem=11395&ctrefitem=1&mcrefitem=2`
    ),
  ],
  dishwasher: [
    product(
      'dishwasher-lg-dfe5',
      '14인용, 프리스탠딩',
      'LG DFE5BGE',
      [598, 600, 845],
      `${LG}/dishwashers/dfe5bge`
    ),
  ],
  'water-purifier': [
    product(
      'water-purifier-lg-wd520',
      '냉온정',
      'LG WD520VCT',
      [168, 400, 398],
      `${LG}/water-purifiers/wd520vct`
    ),
    product(
      'water-purifier-lg-wd525',
      '냉온정, 상하좌우 출수',
      'LG WD525ACB',
      [170, 419, 550],
      `${LG}/water-purifiers/wd525acb`
    ),
    product(
      'water-purifier-lg-ice',
      '얼음정수기',
      'LG WD721RE',
      [240, 465, 497],
      `${LG}/water-purifiers/wd721re`
    ),
  ],
  'washing-machine': [
    product(
      'washing-machine-samsung-top-load',
      '통돌이',
      '삼성 통버블 WA19CG6745BV',
      [637, 701, 1093],
      `${SAMSUNG}/WA19CG6745BV/`,
      { keywords: ['일반세탁기'] }
    ),
    product(
      'washing-machine-samsung-wf24',
      '드럼, 폭 69cm',
      '삼성 WF24CB8850BE',
      [686, 850, 984],
      `${SAMSUNG}/WF24CB8850BE/`
    ),
    product(
      'washing-machine-lg-fg21',
      '드럼, 폭 70cm',
      'LG 트롬 FG21ENR',
      [700, 770, 990],
      `${LG}/washing-machines/fg21enr`
    ),
    product(
      'washing-machine-lg-mini',
      '미니 드럼 8kg',
      'LG 꼬망스 F8WVR',
      [600, 475, 850],
      `${LG}/washing-machines/f8wvr`
    ),
  ],
  'clothing-care-machine': [
    product(
      'clothing-care-lg-steamer',
      '5벌 + 바지 1벌, 스티머 포함',
      'LG 스타일러 SC5MBR82S',
      [600, 620, 1965],
      `${LG}/lg-styler/sc5mbr82s`
    ),
  ],
};
