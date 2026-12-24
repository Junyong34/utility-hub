import type { TransportUnit } from '../../domain/types.ts';

export type ShapeTone = 'main' | 'light' | 'dark';

/** 포장 외경을 1로 본 [가로, 깊이, 높이] 비율이다. 깊이 0이 앞면이다. */
export interface ShapePart {
  min: [number, number, number];
  max: [number, number, number];
  tone: ShapeTone;
}

type Ratio = [number, number, number];

function part(min: Ratio, max: Ratio, tone: ShapeTone = 'main'): ShapePart {
  return { min, max, tone };
}

/** 좌우 한 쌍. 방향을 바꿔도 뒤집혀 보이지 않게 모든 모양은 좌우 대칭이다. */
function pair(min: Ratio, max: Ratio, tone: ShapeTone = 'main'): ShapePart[] {
  return [
    part(min, max, tone),
    part([1 - max[0], min[1], min[2]], [1 - min[0], max[1], max[2]], tone),
  ];
}

function legs(height: number, thickness: number): ShapePart[] {
  return [
    ...pair([0, 0, 0], [thickness, thickness, height], 'dark'),
    ...pair([0, 1 - thickness, 0], [thickness, 1, height], 'dark'),
  ];
}

export const ITEM_SHAPES = {
  crate: [part([0, 0, 0], [1, 1, 1])],
  carton: [
    part([0, 0, 0], [1, 1, 0.996]),
    part([0.43, 0, 0.996], [0.57, 1, 1], 'light'),
  ],
  sofa: [
    part([0, 0, 0], [1, 1, 0.42]),
    part([0, 0.72, 0.42], [1, 1, 1]),
    ...pair([0, 0, 0.42], [0.11, 0.72, 0.7]),
    ...pair([0.12, 0, 0.42], [0.495, 0.71, 0.56], 'light'),
  ],
  chair: [
    ...legs(0.42, 0.12),
    part([0, 0, 0.42], [1, 1, 0.52]),
    part([0, 0.86, 0.52], [1, 1, 1]),
  ],
  table: [...legs(0.9, 0.08), part([0, 0, 0.9], [1, 1, 1])],
  bed: [
    part([0, 0, 0], [1, 1, 0.45]),
    part([0.03, 0, 0.45], [0.97, 0.93, 0.7], 'light'),
    part([0, 0.94, 0.45], [1, 1, 1]),
  ],
  mattress: [part([0, 0, 0], [1, 1, 1], 'light')],
  wardrobe: [
    part([0, 0.05, 0], [1, 1, 1]),
    ...pair([0.02, 0.015, 0.03], [0.495, 0.05, 0.97], 'light'),
    ...pair([0.44, 0, 0.42], [0.47, 0.015, 0.58], 'dark'),
  ],
  drawers: [
    part([0, 0.05, 0], [1, 1, 1]),
    part([0.03, 0, 0.05], [0.97, 0.05, 0.33], 'light'),
    part([0.03, 0, 0.36], [0.97, 0.05, 0.64], 'light'),
    part([0.03, 0, 0.67], [0.97, 0.05, 0.95], 'light'),
  ],
  bookshelf: [
    ...pair([0, 0, 0], [0.05, 1, 1]),
    part([0.05, 0.93, 0], [0.95, 1, 1]),
    ...[0, 0.24, 0.48, 0.72, 0.96].map(z =>
      part([0.05, 0, z], [0.95, 0.93, z + 0.04])
    ),
  ],
  fridge: [
    part([0, 0.06, 0], [1, 1, 1]),
    ...pair([0.01, 0.02, 0.38], [0.495, 0.06, 0.99], 'light'),
    part([0.01, 0.02, 0.02], [0.99, 0.06, 0.36], 'light'),
    ...pair([0.45, 0, 0.5], [0.475, 0.02, 0.85], 'dark'),
  ],
  tv: [
    part([0.3, 0, 0], [0.7, 1, 0.06]),
    part([0, 0.25, 0.06], [1, 0.75, 1], 'dark'),
  ],
  washer: [
    part([0, 0.05, 0], [1, 1, 1], 'light'),
    part([0.22, 0, 0.2], [0.78, 0.05, 0.72], 'dark'),
    part([0.03, 0, 0.84], [0.97, 0.05, 0.97]),
  ],
} satisfies Record<string, ShapePart[]>;

export type ItemShape = keyof typeof ITEM_SHAPES;

/** 앞에 있는 규칙이 우선한다. ‘소파 테이블’은 소파가 아니라 테이블이다. */
const SHAPE_RULES: [ItemShape, RegExp][] = [
  ['chair', /의자|chair/i],
  ['drawers', /서랍|협탁|거실장|화장대|수납|drawer|nightstand|tv-stand/i],
  ['table', /테이블|식탁|책상|table|desk(?!top)/i],
  ['sofa', /소파|sofa/i],
  ['mattress', /매트리스|mattress/i],
  ['bed', /침대|\bbed\b/i],
  ['wardrobe', /장롱|옷장|의류관리기|wardrobe|closet/i],
  ['bookshelf', /책장|선반|bookshel|bookcase|\bshel/i],
  ['fridge', /냉장고|fridge|refrigerator/i],
  ['washer', /세탁|건조기|식기세척|washer|dryer/i],
  ['tv', /티비|텔레비전|모니터|거울|\btv\b|monitor|mirror/i],
  ['carton', /박스|상자|\bbox\b/i],
];

/** 품목 모양을 고르는 유일한 곳. 나중에 모델로 바꿀 때도 여기서 고른다. */
export function pickItemShape(
  unit: Pick<TransportUnit, 'itemId' | 'label'>
): ItemShape {
  const text = `${unit.itemId ?? ''} ${unit.label}`;
  return SHAPE_RULES.find(([, pattern]) => pattern.test(text))?.[0] ?? 'crate';
}
