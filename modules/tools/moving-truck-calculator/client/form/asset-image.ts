import { getItemKind } from '../../domain/item-kinds.ts';
import { BOX_PRESETS, ITEMS } from '../../domain/items.ts';

const IMAGE_ROOT = '/images/moving-truck';

/** 규격을 골랐으면 그 제품을, 아니면 품목을 가리킨다. 박스는 품목이 없다. */
export interface AssetImageKey {
  itemId: string | null;
  variantId?: string | null;
}

export interface AssetImageFiles {
  /** 카드와 목록에 쓰는 400×300 그림. */
  small: string;
  /** 크게 볼 때 쓰는 640×480 그림. */
  large: string;
}

/** 박스는 크기마다 기본 색 그림이 한 장씩 있다. 색은 아직 고르지 않는다. */
const BOX_IDS = new Set(BOX_PRESETS.map(({ id }) => id));

/** 규격마다 그림이 한 장씩 있다. */
const VARIANT_IDS = new Map(
  ITEMS.map(({ id, variants }) => [id, new Set(variants.map(v => v.id))])
);

function findImagePath({ itemId, variantId }: AssetImageKey): string | null {
  if (!itemId)
    return variantId && BOX_IDS.has(variantId) ? `boxes/${variantId}` : null;
  if (!getItemKind(itemId)) return null;
  return variantId && VARIANT_IDS.get(itemId)?.has(variantId)
    ? `variants/${variantId}`
    : `items/${itemId}`;
}

/** 규격, 품목 대표, 박스 순으로 찾는다. 직접 입력한 짐은 그림이 없다. */
export function getAssetImage(key: AssetImageKey): AssetImageFiles | null {
  const path = findImagePath(key);
  return path
    ? {
        small: `${IMAGE_ROOT}/small/${path}.webp`,
        large: `${IMAGE_ROOT}/${path}.webp`,
      }
    : null;
}
