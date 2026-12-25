import { BOX_PRESETS, ITEMS } from './items.ts';
import type { ItemSize, ItemVariant } from './types.ts';

function findVariant(itemId: string, variantId: string): ItemVariant {
  const variant = ITEMS.find(({ id }) => id === itemId)?.variants.find(
    ({ id }) => id === variantId
  );
  if (!variant) throw new Error(`비교 예시의 규격이 없습니다: ${variantId}`);
  return variant;
}

function findBox(boxId: string): ItemVariant {
  const box = BOX_PRESETS.find(({ id }) => id === boxId);
  if (!box) throw new Error(`비교 예시의 박스가 없습니다: ${boxId}`);
  return box;
}

function getVolumeMm3({ widthMm, depthMm, heightMm }: ItemSize): number {
  return widthMm * depthMm * heightMm;
}

const SOFA = {
  itemId: 'sofa',
  name: '3인용 소파(IKEA KIVIK)',
  variant: findVariant('sofa', 'sofa-3-seat'),
};
const TV_STAND = {
  itemId: 'tv-stand',
  name: '거실장(IKEA BESTÅ)',
  variant: findVariant('tv-stand', 'tv-stand-180'),
};
export const EXAMPLE_REFRIGERATOR = {
  itemId: 'refrigerator',
  name: '냉장고(LG 871L)',
  variant: findVariant('refrigerator', 'refrigerator-lg-871'),
};

function createCase(
  label: string,
  entries: (typeof SOFA)[],
  combinationId: string
) {
  return {
    label,
    entries,
    volumeMm3: entries.reduce(
      (sum, { variant }) => sum + getVolumeMm3(variant.size),
      0
    ),
    combinationId,
  };
}

/**
 * 안내 글에 싣는 비교 예시. 요청마다 배치를 계산하지 않도록 후보 차량을 적어 두고,
 * 실제 계산과 같은지는 `truck-example.test.mjs`가 확인한다.
 */
export const TRUCK_EXAMPLE = {
  withRefrigerator: createCase(
    '냉장고 포함',
    [SOFA, TV_STAND, EXAMPLE_REFRIGERATOR],
    '2-5t'
  ),
  withoutRefrigerator: createCase('냉장고 제외', [SOFA, TV_STAND], '1t'),
};

const EXAMPLE_BOX = findBox('danpla-medium');
const EXAMPLE_BOX_COUNT = 10;

export const BOX_EXAMPLE = {
  size: EXAMPLE_BOX.size,
  count: EXAMPLE_BOX_COUNT,
  volumeMm3: getVolumeMm3(EXAMPLE_BOX.size) * EXAMPLE_BOX_COUNT,
};
