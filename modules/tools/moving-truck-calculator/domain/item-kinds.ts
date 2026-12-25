/** 공간과 별개로 짐을 찾는 기준. 계산에는 쓰지 않는다. */
export type ItemKind =
  | 'seating'
  | 'bed'
  | 'table'
  | 'storage'
  | 'appliance'
  | 'living';

export const ITEM_KINDS: readonly { id: ItemKind; label: string }[] = [
  { id: 'seating', label: '소파·의자' },
  { id: 'bed', label: '침대·침구' },
  { id: 'table', label: '책상·식탁' },
  { id: 'storage', label: '수납가구' },
  { id: 'appliance', label: '가전' },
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
  table: [
    'desk',
    'kids-desk',
    'dining-table',
    'coffee-table',
    'dressing-table',
  ],
  storage: [
    'tv-stand',
    'display-cabinet',
    'wardrobe',
    'closet',
    'drawer-chest',
    'nightstand',
    'bookcase',
    'clothes-rack',
    'desk-drawer-unit',
    'toy-organizer',
    'kitchen-cabinet',
    'trolley',
    'shelf',
    'shoe-cabinet',
  ],
  appliance: [
    'tv',
    'air-purifier',
    'standing-air-conditioner',
    'wall-air-conditioner',
    'window-air-conditioner',
    'outdoor-unit',
    'dehumidifier',
    'electric-fan',
    'robot-vacuum',
    'cordless-vacuum',
    'desktop-computer',
    'monitor',
    'refrigerator',
    'kimchi-refrigerator',
    'freezer',
    'wine-cellar',
    'microwave',
    'dishwasher',
    'oven',
    'gas-range',
    'water-purifier',
    'washing-machine',
    'dryer',
    'washer-dryer-tower',
    'clothing-care-machine',
  ],
  living: [
    'floor-lamp',
    'rug',
    'cat-tower',
    'full-length-mirror',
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
