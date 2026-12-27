import type { ItemVariant } from './types.ts';

/**
 * 이사업체에서 많이 쓰는 크기. 대여 업체와 판매처의 안내가 겹치는 규격만 둔다.
 * 근거는 docs/specs/tools/moving-truck-data-sources.md의 ‘이사업체에서 많이 쓰는 크기’.
 */
const MOVER_BOX_USES: Readonly<Record<string, string>> = {
  'danpla-medium': '가장 많이 쓰는 기본 크기',
  'danpla-large': '옷·이불처럼 부피 큰 짐',
  'crate-large': '책·그릇처럼 무거운 짐',
};

/** 이사업체에서 많이 쓰는 박스면 쓰임새, 아니면 null. */
export function getMoverBoxUse(variantId: string): string | null {
  return Object.hasOwn(MOVER_BOX_USES, variantId)
    ? MOVER_BOX_USES[variantId]
    : null;
}

/** 이사업체에서 많이 쓰는 박스, 종이 박스, 나머지 순서로 놓는다. */
export function sortBoxes(presets: readonly ItemVariant[]): ItemVariant[] {
  const rank = ({ id }: ItemVariant) =>
    getMoverBoxUse(id) ? 0 : id.startsWith('box-') ? 1 : 2;
  return presets.toSorted((a, b) => rank(a) - rank(b));
}
