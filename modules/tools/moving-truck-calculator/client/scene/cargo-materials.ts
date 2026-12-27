import { BOX_COLORS, type BoxColor } from './box-colors.ts';
import { findItemIdByShape, type ItemShape } from './item-shape.ts';

/**
 * 짐 고르기 그림과 트럭 장면이 함께 쓰는 재질. 배치 계산에는 영향을 주지 않는다.
 *
 * pattern: 나뭇결(wood)이나 천 짜임(weave)을 입힌다.
 * corner: 모서리를 둥글리는 반지름(m). 천은 크게, 나무판은 작게 둔다.
 */
export interface CargoMaterial {
  color: string;
  roughness: number;
  corner: number;
  metalness?: number;
  clearcoat?: number;
  sheen?: number;
  opacity?: number;
  pattern?: 'wood' | 'weave' | 'flute';
  bumpScale?: number;
  lineColor?: string;
  /** 무늬가 긴 쪽 대신 높이를 따른다. */
  upright?: boolean;
  lines?: number;
  lineAlpha?: number;
  specks?: number;
}

export type CargoMaterials = Record<
  'main' | 'light' | 'dark' | 'mirror',
  CargoMaterial
>;

const wood = (
  color: string,
  lineColor: string,
  roughness = 0.55
): CargoMaterial => ({
  pattern: 'wood',
  color,
  lineColor,
  roughness,
  corner: 0.006,
});
const fabric = (color: string): CargoMaterial => ({
  pattern: 'weave',
  color,
  roughness: 0.95,
  bumpScale: 1.2,
  sheen: 0.6,
  corner: 0.045,
});
const leather = (color: string): CargoMaterial => ({
  pattern: 'weave',
  color,
  roughness: 0.5,
  bumpScale: 0.4,
  clearcoat: 0.3,
  corner: 0.035,
});
const plastic = (color: string, roughness = 0.45): CargoMaterial => ({
  color,
  roughness,
  clearcoat: 0.2,
  corner: 0.012,
});
const painted = (color: string): CargoMaterial => ({
  color,
  roughness: 0.65,
  corner: 0.006,
});
const metal = (color: string, metalness = 0.4): CargoMaterial => ({
  color,
  roughness: 0.4,
  metalness,
  corner: 0.008,
});

const MATERIALS = {
  oak: wood('#cfa678', '#80552c'),
  birch: wood('#e2c9a4', '#a98254'),
  walnut: wood('#85583a', '#3c2110', 0.5),
  darkWood: wood('#4a3328', '#1f120b', 0.4),

  beigeFabric: fabric('#cfc3b0'),
  sandFabric: fabric('#ddd3c3'),
  whiteFabric: fabric('#efece5'),
  greyFabric: fabric('#8b9098'),
  charcoalFabric: fabric('#3d4148'),
  blueFabric: fabric('#8ea4b8'),
  navyFabric: fabric('#3f5068'),
  sageFabric: fabric('#a3b09a'),
  rugFabric: fabric('#b98f78'),
  sisal: fabric('#c4a478'),
  brownLeather: leather('#4a3428'),
  camelLeather: leather('#a9764a'),
  creamLeather: leather('#d9ccb8'),
  blackLeather: leather('#2d2c2e'),

  whitePaint: painted('#ebe7df'),
  greigePaint: painted('#cdc5b8'),
  stone: { color: '#a39c94', roughness: 0.4, clearcoat: 0.4, corner: 0.01 },
  whiteAppliance: {
    color: '#ecebe8',
    roughness: 0.32,
    clearcoat: 0.4,
    corner: 0.018,
  },
  greyAppliance: {
    color: '#aeb1b4',
    roughness: 0.4,
    clearcoat: 0.3,
    corner: 0.018,
  },
  whitePlastic: plastic('#e8e6e1'),
  greyPlastic: plastic('#a7abb0'),
  blackPlastic: plastic('#2a2c30'),
  sagePlastic: plastic('#9fb39a'),
  skyPlastic: plastic('#a3bfd0'),
  mustardPlastic: plastic('#d9ad5b'),
  coralPlastic: plastic('#d98d74'),
  navyPlastic: plastic('#3d5270'),
  tealPlastic: plastic('#4f8583'),

  steel: metal('#c3c6ca', 0.3),
  darkSteel: metal('#5b5f66'),
  blackSteel: metal('#292b2f', 0.2),
  whiteSteel: metal('#e6e4df', 0),
  brass: metal('#c9a35a', 0.6),
  blueFrame: metal('#4c7593', 0.2),

  darkGlass: { color: '#15181d', roughness: 0.08, clearcoat: 1, corner: 0.006 },
  screen: { color: '#20262f', roughness: 0.12, clearcoat: 1, corner: 0.006 },
  paleGlass: {
    color: '#c9d8da',
    roughness: 0.1,
    clearcoat: 1,
    corner: 0.006,
  },
  mirror: { color: '#c6d3da', roughness: 0.06, metalness: 0.25, corner: 0.006 },
  lampShade: { color: '#f5e6c8', roughness: 0.9, corner: 0.01 },
  leaf: { color: '#5c8650', roughness: 0.7, corner: 0.02 },
  clay: { color: '#b9694a', roughness: 0.85, corner: 0.01 },
  onggi: { color: '#5d3a2a', roughness: 0.28, clearcoat: 0.6, corner: 0.012 },
} satisfies Record<string, CargoMaterial>;

type MaterialNames = [
  main: keyof typeof MATERIALS,
  light: keyof typeof MATERIALS,
  dark: keyof typeof MATERIALS,
];

/** 품목마다 [본체, 밝은 부분, 짙은 부분]의 재질. */
const ITEM_MATERIALS: Record<string, MaterialNames> = {
  // 소파·의자
  sofa: ['beigeFabric', 'sandFabric', 'beigeFabric'],
  recliner: ['camelLeather', 'camelLeather', 'brownLeather'],
  'massage-chair': ['blackLeather', 'camelLeather', 'blackPlastic'],
  'office-chair': ['charcoalFabric', 'charcoalFabric', 'blackPlastic'],
  'kids-chair': ['birch', 'birch', 'whitePaint'],
  'dining-chair': ['oak', 'oak', 'walnut'],
  'dining-bench': ['oak', 'oak', 'blackSteel'],
  'bar-stool': ['walnut', 'walnut', 'blackSteel'],
  // 침대·침구
  'bed-frame': ['oak', 'whiteFabric', 'walnut'],
  mattress: ['greyFabric', 'whiteFabric', 'greyFabric'],
  'stone-bed': ['walnut', 'stone', 'darkWood'],
  'folding-mattress': ['blueFabric', 'blueFabric', 'navyFabric'],
  'bunk-bed': ['birch', 'whiteFabric', 'birch'],
  crib: ['birch', 'whitePaint', 'birch'],
  'bedding-bundle': ['blueFabric', 'whiteFabric', 'navyFabric'],
  // 책상·식탁
  desk: ['birch', 'birch', 'whiteSteel'],
  'kids-desk': ['birch', 'birch', 'skyPlastic'],
  'dining-table': ['oak', 'oak', 'blackSteel'],
  'coffee-table': ['walnut', 'walnut', 'walnut'],
  'side-table': ['oak', 'oak', 'oak'],
  'kitchen-island': ['oak', 'whitePaint', 'brass'],
  'display-table': ['whitePaint', 'whitePaint', 'blackSteel'],
  // 옷장·화장대
  wardrobe: ['whitePaint', 'whitePaint', 'brass'],
  closet: ['oak', 'whitePaint', 'brass'],
  'clothes-rack': ['blackSteel', 'blackSteel', 'blackSteel'],
  'dressing-table': ['oak', 'whitePaint', 'brass'],
  'full-length-mirror': ['oak', 'mirror', 'walnut'],
  'console-table': ['walnut', 'walnut', 'blackSteel'],
  // 수납장·선반
  'tv-stand': ['walnut', 'walnut', 'blackSteel'],
  'display-cabinet': ['walnut', 'paleGlass', 'walnut'],
  'drawer-chest': ['oak', 'whitePaint', 'brass'],
  nightstand: ['oak', 'oak', 'walnut'],
  bookcase: ['walnut', 'walnut', 'walnut'],
  'desk-drawer-unit': ['whiteSteel', 'whiteSteel', 'darkSteel'],
  'toy-organizer': ['birch', 'sagePlastic', 'whitePaint'],
  'kitchen-cabinet': ['oak', 'greigePaint', 'darkSteel'],
  trolley: ['whiteSteel', 'whiteSteel', 'whiteSteel'],
  shelf: ['oak', 'oak', 'blackSteel'],
  'shoe-cabinet': ['oak', 'greigePaint', 'darkSteel'],
  'storage-cabinet': ['oak', 'oak', 'blackSteel'],
  'slim-cabinet': ['whitePlastic', 'whitePlastic', 'greyPlastic'],
  'wall-shelf': ['oak', 'oak', 'blackSteel'],
  'storage-bench': ['birch', 'whitePaint', 'birch'],
  'shop-counter': ['walnut', 'walnut', 'brass'],
  'display-rack': ['whiteSteel', 'whiteSteel', 'greyPlastic'],
  showcase: ['steel', 'paleGlass', 'blackSteel'],
  // 주방가전
  refrigerator: ['steel', 'steel', 'darkSteel'],
  'kimchi-refrigerator': ['whiteAppliance', 'whiteAppliance', 'darkSteel'],
  freezer: ['whiteAppliance', 'whiteAppliance', 'darkSteel'],
  'wine-cellar': ['blackSteel', 'darkSteel', 'darkGlass'],
  microwave: ['whiteAppliance', 'whiteAppliance', 'darkGlass'],
  dishwasher: ['steel', 'steel', 'blackPlastic'],
  oven: ['steel', 'steel', 'darkGlass'],
  'gas-range': ['steel', 'blackSteel', 'darkSteel'],
  'water-purifier': ['whiteAppliance', 'greyAppliance', 'blackPlastic'],
  // 세탁·청소가전
  'washing-machine': ['whiteAppliance', 'darkGlass', 'darkSteel'],
  dryer: ['whiteAppliance', 'darkGlass', 'darkSteel'],
  'washer-dryer-tower': ['whiteAppliance', 'darkGlass', 'darkSteel'],
  'clothing-care-machine': ['greigePaint', 'greigePaint', 'mirror'],
  'robot-vacuum': ['whiteAppliance', 'greyAppliance', 'blackPlastic'],
  'cordless-vacuum': ['steel', 'greyPlastic', 'darkSteel'],
  // 냉난방·공기
  'standing-air-conditioner': ['whiteAppliance', 'whiteAppliance', 'darkSteel'],
  'wall-air-conditioner': ['whiteAppliance', 'whiteAppliance', 'darkSteel'],
  'window-air-conditioner': ['whiteAppliance', 'whiteAppliance', 'darkSteel'],
  'outdoor-unit': ['whiteAppliance', 'greyAppliance', 'darkSteel'],
  'air-purifier': ['whiteAppliance', 'greyAppliance', 'darkSteel'],
  dehumidifier: ['whiteAppliance', 'greyAppliance', 'darkSteel'],
  'electric-fan': ['whitePlastic', 'greyPlastic', 'darkSteel'],
  heater: ['greyAppliance', 'whiteAppliance', 'blackPlastic'],
  // TV·컴퓨터
  tv: ['blackPlastic', 'darkSteel', 'screen'],
  monitor: ['greyPlastic', 'greyPlastic', 'screen'],
  'desktop-computer': ['blackSteel', 'skyPlastic', 'darkGlass'],
  'projector-screen': ['blackSteel', 'whitePaint', 'blackSteel'],
  speaker: ['walnut', 'darkSteel', 'blackPlastic'],
  printer: ['whitePlastic', 'whitePlastic', 'blackPlastic'],
  // 생활·취미
  'floor-lamp': ['brass', 'lampShade', 'blackSteel'],
  rug: ['rugFabric', 'whiteFabric', 'sisal'],
  'cat-tower': ['sandFabric', 'sisal', 'charcoalFabric'],
  'play-mat': ['sagePlastic', 'sagePlastic', 'whitePlastic'],
  stroller: ['greyFabric', 'charcoalFabric', 'blackPlastic'],
  'drying-rack': ['steel', 'steel', 'greyPlastic'],
  bicycle: ['blueFrame', 'steel', 'blackPlastic'],
  'camping-box': ['sagePlastic', 'birch', 'blackPlastic'],
  'flower-pot': ['walnut', 'leaf', 'clay'],
  'recycling-bin': ['whitePlastic', 'sagePlastic', 'greyPlastic'],
  crock: ['onggi', 'onggi', 'onggi'],
  'golf-bag': ['navyFabric', 'whiteFabric', 'blackLeather'],
  piano: ['darkWood', 'whitePaint', 'darkWood'],
  treadmill: ['darkSteel', 'greyPlastic', 'blackPlastic'],
  'exercise-bike': ['whitePlastic', 'greyPlastic', 'blackPlastic'],
  suitcase: ['tealPlastic', 'tealPlastic', 'darkSteel'],
  safe: ['darkSteel', 'steel', 'blackSteel'],
  'picture-frame': ['walnut', 'whitePaint', 'walnut'],
  'window-blind': ['whiteFabric', 'greyFabric', 'greyFabric'],
  partition: ['birch', 'whiteFabric', 'walnut'],
  'trash-bin': ['steel', 'steel', 'blackPlastic'],
  'instrument-case': ['brownLeather', 'brownLeather', 'brass'],
  'pet-house': ['birch', 'coralPlastic', 'darkWood'],
};

/** 같은 품목이라도 모양이 달라 부분의 뜻이 바뀌는 경우. */
const SHAPE_MATERIALS: Partial<Record<ItemShape, MaterialNames>> = {
  sofaHeadrest: ['creamLeather', 'creamLeather', 'blackSteel'],
  sofaSlimLeg: ['greyFabric', 'greyFabric', 'walnut'],
  sofaLow: ['sandFabric', 'whiteFabric', 'walnut'],
};

/** 두 #rrggbb 색을 섞는다. amount가 1이면 target이다. */
function mix(hex: string, target: string, amount: number): string {
  const channels = (value: string) =>
    [1, 3, 5].map(at => parseInt(value.slice(at, at + 2), 16));
  const goal = channels(target);
  return `#${channels(hex)
    .map((value, index) =>
      Math.round(value + (goal[index] - value) * amount)
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`;
}
const lighten = (hex: string, amount: number) => mix(hex, '#ffffff', amount);
const darken = (hex: string, amount: number) => mix(hex, '#000000', amount);

/** 박스는 판매 색상마다 그려서, 색을 받아 [본체, 밝은 부분, 짙은 부분]의 재질을 만든다. */
type BoxShape = keyof typeof BOX_COLORS;

const BOX_MATERIALS: Record<
  BoxShape,
  (color: string, colorId: string) => CargoMaterial[]
> = {
  carton: color => {
    const board: CargoMaterial = {
      pattern: 'flute',
      upright: true,
      color,
      lineColor: '#7a5228',
      lines: 90,
      lineAlpha: 0.09,
      specks: 2600,
      roughness: 0.92,
      corner: 0.005,
    };
    const tape = {
      color: '#dfc08a',
      roughness: 0.22,
      clearcoat: 0.8,
      corner: 0.001,
    };
    return [board, tape, board];
  },
  danplaBox: color => {
    const sheet: CargoMaterial = {
      pattern: 'flute',
      upright: true,
      color,
      lineColor: darken(color, 0.55),
      lines: 56,
      lineAlpha: 0.2,
      roughness: 0.5,
      clearcoat: 0.15,
      corner: 0.004,
    };
    return [
      sheet,
      { ...plastic(lighten(color, 0.12)), corner: 0.008 },
      { ...plastic(darken(color, 0.4)), corner: 0.005 },
    ];
  },
  plasticCrate: color => [
    { ...plastic(color, 0.38), corner: 0.005 },
    { ...plastic(lighten(color, 0.1), 0.34), corner: 0.007 },
    { ...plastic(darken(color, 0.45), 0.5), corner: 0.004 },
  ],
  livingBox: (color, colorId) => [
    { ...plastic(color, 0.35), corner: 0.014 },
    {
      ...plastic(lighten(color, 0.18), 0.25),
      clearcoat: 0.6,
      corner: 0.03,
      ...(colorId === 'clear' ? { opacity: 0.42 } : {}),
    },
    { ...plastic(darken(color, 0.3)), corner: 0.006 },
  ],
};

export function getBoxMaterials(
  shape: BoxShape,
  { id, hex }: BoxColor
): CargoMaterials {
  const [main, light, dark] = BOX_MATERIALS[shape](hex, id);
  return { main, light, dark, mirror: MATERIALS.mirror };
}

const isBoxShape = (shape: ItemShape): shape is BoxShape => shape in BOX_COLORS;

/** 모양을 모르는 짐은 그림이 없어 행마다 다른 색으로 구별한다. 선택 표시와 헷갈리지 않게 주황은 뺐다. */
const UNKNOWN_COLORS = [
  '#e3bf7c',
  '#a9b792',
  '#b5835a',
  '#9db4bd',
  '#d9a08b',
  '#8f7a5d',
  '#d8cba8',
  '#7f9a86',
];

/** 품목 ID가 없는 직접 입력 짐은 모양이 같은 품목의 재질을 쓴다. */
export function getCargoMaterials(
  itemId: string | null,
  shape: ItemShape,
  colorIndex = 0
): CargoMaterials {
  if (isBoxShape(shape)) return getBoxMaterials(shape, BOX_COLORS[shape][0]);
  const names =
    SHAPE_MATERIALS[shape] ??
    ITEM_MATERIALS[itemId ?? ''] ??
    ITEM_MATERIALS[findItemIdByShape(shape) ?? ''];
  if (!names) {
    const paint = {
      ...painted(UNKNOWN_COLORS[colorIndex % UNKNOWN_COLORS.length]),
      corner: 0.02,
    };
    return { main: paint, light: paint, dark: paint, mirror: paint };
  }
  const [main, light, dark] = names.map(name => MATERIALS[name]);
  return { main, light, dark, mirror: MATERIALS.mirror };
}
