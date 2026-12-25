/** 공간과 별개로 짐을 찾는 기준. 계산에는 쓰지 않는다. */
export type ItemKind =
  | 'seating'
  | 'bed'
  | 'table'
  | 'wardrobe'
  | 'storage'
  | 'kitchen-appliance'
  | 'laundry-cleaning'
  | 'climate'
  | 'screen'
  | 'living';

export const ITEM_KINDS: readonly { id: ItemKind; label: string }[] = [
  { id: 'seating', label: '소파·의자' },
  { id: 'bed', label: '침대·침구' },
  { id: 'table', label: '책상·식탁' },
  { id: 'wardrobe', label: '옷장·화장대' },
  { id: 'storage', label: '수납장·선반' },
  { id: 'kitchen-appliance', label: '주방가전' },
  { id: 'laundry-cleaning', label: '세탁·청소가전' },
  { id: 'climate', label: '냉난방·공기' },
  { id: 'screen', label: 'TV·컴퓨터' },
  { id: 'living', label: '생활·취미' },
];

const ITEM_IDS: Record<ItemKind, readonly string[]> = {
  seating: [
    'sofa',
    'recliner',
    'massage-chair',
    'office-chair',
    'kids-chair',
    'dining-chair',
    'dining-bench',
  ],
  bed: [
    'bed-frame',
    'mattress',
    'stone-bed',
    'folding-mattress',
    'bunk-bed',
    'crib',
    'bedding-bundle',
  ],
  table: ['desk', 'kids-desk', 'dining-table', 'coffee-table'],
  wardrobe: [
    'wardrobe',
    'closet',
    'clothes-rack',
    'dressing-table',
    'full-length-mirror',
  ],
  storage: [
    'tv-stand',
    'display-cabinet',
    'drawer-chest',
    'nightstand',
    'bookcase',
    'desk-drawer-unit',
    'toy-organizer',
    'kitchen-cabinet',
    'trolley',
    'shelf',
    'shoe-cabinet',
  ],
  'kitchen-appliance': [
    'refrigerator',
    'kimchi-refrigerator',
    'freezer',
    'wine-cellar',
    'microwave',
    'dishwasher',
    'oven',
    'gas-range',
    'water-purifier',
  ],
  'laundry-cleaning': [
    'washing-machine',
    'dryer',
    'washer-dryer-tower',
    'clothing-care-machine',
    'robot-vacuum',
    'cordless-vacuum',
  ],
  climate: [
    'standing-air-conditioner',
    'wall-air-conditioner',
    'window-air-conditioner',
    'outdoor-unit',
    'air-purifier',
    'dehumidifier',
    'electric-fan',
  ],
  screen: ['tv', 'monitor', 'desktop-computer'],
  living: [
    'floor-lamp',
    'rug',
    'cat-tower',
    'play-mat',
    'stroller',
    'drying-rack',
    'bicycle',
    'camping-box',
    'flower-pot',
    'recycling-bin',
    'crock',
    'golf-bag',
    'piano',
    'treadmill',
    'exercise-bike',
    'suitcase',
    'safe',
  ],
};

const KIND_BY_ITEM = new Map(
  ITEM_KINDS.flatMap(({ id }) => ITEM_IDS[id].map(itemId => [itemId, id]))
);

export function getItemKind(itemId: string): ItemKind | null {
  return KIND_BY_ITEM.get(itemId) ?? null;
}
