import type { ItemVariant } from './types.ts';

export interface MoverBox {
  variant: ItemVariant;
  /** 어떤 짐에 쓰는지 알려주는 짧은 안내. */
  use: string;
}

export interface BoxGroups {
  movers: MoverBox[];
  paper: ItemVariant[];
  others: ItemVariant[];
}

/**
 * 이사업체에서 많이 쓰는 크기. 대여 업체와 판매처의 안내가 겹치는 규격만 둔다.
 * 근거는 docs/specs/tools/moving-truck-data-sources.md의 ‘이사업체에서 많이 쓰는 크기’.
 */
const MOVER_BOX_USES: Readonly<Record<string, string>> = {
  'danpla-medium': '가장 많이 쓰는 기본 크기',
  'danpla-large': '옷·이불처럼 부피 큰 짐',
  'crate-large': '책·그릇처럼 무거운 짐',
};

export function isMoverBox(variantId: string): boolean {
  return Object.hasOwn(MOVER_BOX_USES, variantId);
}

/** 박스를 고르기 쉬운 순서로 나눈다. 모든 박스는 한 묶음에만 들어간다. */
export function groupBoxes(presets: readonly ItemVariant[]): BoxGroups {
  const rest = presets.filter(({ id }) => !isMoverBox(id));
  return {
    movers: presets
      .filter(({ id }) => isMoverBox(id))
      .map(variant => ({ variant, use: MOVER_BOX_USES[variant.id] })),
    paper: rest.filter(({ id }) => id.startsWith('box-')),
    others: rest.filter(({ id }) => !id.startsWith('box-')),
  };
}
