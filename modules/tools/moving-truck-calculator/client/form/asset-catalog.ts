import { sortBoxes } from '../../domain/box-groups.ts';
import { searchCatalog } from '../../domain/catalog-search.ts';
import {
  ITEM_KINDS,
  getItemKind,
  type ItemKind,
} from '../../domain/item-kinds.ts';
import { ITEMS } from '../../domain/items.ts';
import type {
  ItemDefinition,
  ItemVariant,
  MovingDataSet,
  TransportUnit,
} from '../../domain/types.ts';
import { SPACES } from '../../ui/calculator/spaces.ts';

export const ALL = 'all';

export type AssetKind = ItemKind | 'box';

export const ASSET_KINDS: readonly { id: AssetKind; label: string }[] = [
  ...ITEM_KINDS,
  { id: 'box', label: '박스' },
];

export interface AssetFilter {
  query: string;
  kind: AssetKind | typeof ALL;
}

/** 이미지 카드 한 장. 규격이 여럿인 품목도 한 장이다. */
export type Asset =
  | {
      kind: 'item';
      key: string;
      item: ItemDefinition;
      /** 검색어에 맞는 규격. 없으면 null. */
      variantId: string | null;
      /** 검색어에 맞는 규격이 모두 한 브랜드면 그 브랜드. */
      brand: string | null;
    }
  | { kind: 'box'; key: string; item: null; variant: ItemVariant };

export interface AssetResult {
  assets: Asset[];
  /** 정확히 맞는 짐이 없어 비슷한 품목을 보여주는 중이다. */
  similar: boolean;
}

/** 같은 종류의 짐을 모은 한 줄. */
export interface AssetShelf {
  kind: AssetKind;
  label: string;
  assets: Asset[];
}

export const INITIAL_FILTER: AssetFilter = { query: '', kind: ALL };

const IMAGE_ROOT = '/images/moving-truck';

/** 박스는 기본 색 이미지만 쓴다. 색은 아직 트럭 장면에 반영되지 않는다. */
const BOX_IMAGES: readonly [prefix: string, file: string][] = [
  ['box-', 'carton-brown'],
  ['danpla-', 'danplaBox-gray'],
  ['crate-', 'plasticCrate-green'],
  ['living-box-', 'livingBox-clear'],
];

/** 규격마다 그림이 한 장씩 있다. */
const VARIANT_IDS = new Map(
  ITEMS.map(({ id, variants }) => [id, new Set(variants.map(v => v.id))])
);

/** 규격을 골랐으면 그 제품의 그림, 아니면 품목의 대표 그림이다. */
export function getAssetImage(
  itemId: string | null,
  variantId: string | null = null
): string | null {
  if (!itemId || !getItemKind(itemId)) return null;
  return variantId && VARIANT_IDS.get(itemId)?.has(variantId)
    ? `${IMAGE_ROOT}/variants/${variantId}.webp`
    : `${IMAGE_ROOT}/items/${itemId}.webp`;
}

/** 규격에 나온 순서대로 모은 브랜드. */
export function getBrands(variants: readonly ItemVariant[]): string[] {
  return [...new Set(variants.flatMap(({ brand }) => brand ?? []))];
}

export function getBoxImage(variantId: string | null): string | null {
  const file = BOX_IMAGES.find(([prefix]) => variantId?.startsWith(prefix));
  return file ? `${IMAGE_ROOT}/boxes/${file[1]}.webp` : null;
}

/** 배치된 짐의 그림. 직접 입력한 짐은 그림이 없다. */
export function getUnitImage({
  itemId,
  variantId,
}: Pick<TransportUnit, 'itemId' | 'variantId'>): string | null {
  return itemId
    ? getAssetImage(itemId, variantId)
    : getBoxImage(variantId ?? null);
}

function matchesQuery(data: MovingDataSet, query: string): AssetResult {
  const toItem = (item: ItemDefinition, matched: ItemVariant[] = []): Asset => {
    const brands = getBrands(matched);
    return {
      kind: 'item',
      key: item.id,
      item,
      variantId: matched[0]?.id ?? null,
      brand: brands.length === 1 ? brands[0] : null,
    };
  };
  const toBox = (variant: ItemVariant): Asset => ({
    kind: 'box',
    key: variant.id,
    item: null,
    variant,
  });
  if (query.trim() === '') {
    return {
      similar: false,
      assets: [
        ...data.items.map(item => toItem(item)),
        ...sortBoxes(data.boxPresets).map(toBox),
      ],
    };
  }

  const { items, variants, alternatives } = searchCatalog(data, query);
  const cards = new Map(
    items.map(item => [
      item.id,
      // 품목 이름만으로 찾았으면 특정 규격을 고른 것이 아니다.
      toItem(item),
    ])
  );
  for (const { item, variant } of variants) {
    if (!item) cards.set(variant.id, toBox(variant));
    else if (!cards.has(item.id)) {
      const matched = variants.filter(match => match.item === item);
      cards.set(
        item.id,
        toItem(
          item,
          matched.map(match => match.variant)
        )
      );
    }
  }
  // ‘아이방’처럼 공간 이름만 적으면 그 공간에 두는 짐을 이어서 보여준다.
  const space = SPACES.find(({ label }) => label === query.trim());
  for (const item of data.items)
    if (item.spaceId === space?.id && !cards.has(item.id))
      cards.set(item.id, toItem(item));
  const similar = cards.size === 0 && alternatives.length > 0;
  return {
    similar,
    assets: similar
      ? alternatives.map(item => toItem(item))
      : [...cards.values()],
  };
}

function getKind(asset: Asset): AssetKind | null {
  return asset.kind === 'box' ? 'box' : getItemKind(asset.item.id);
}

export function findAssets(
  data: MovingDataSet,
  { query, kind }: AssetFilter
): AssetResult {
  const { assets, similar } = matchesQuery(data, query);
  const shown = assets.filter(asset => kind === ALL || getKind(asset) === kind);
  return { assets: shown, similar: similar && shown.length > 0 };
}

/** 종류마다 한 줄씩, 정해 둔 종류 순서로 나눈다. */
export function listShelves(data: MovingDataSet): AssetShelf[] {
  const { assets } = matchesQuery(data, '');
  return ASSET_KINDS.map(({ id, label }) => ({
    kind: id,
    label,
    assets: assets.filter(asset => getKind(asset) === id),
  }));
}

/** 검색어에 맞는 짐이 종류마다 몇 개인지 센다. */
export function countKinds(
  data: MovingDataSet,
  query: string
): Map<AssetKind, number> {
  const counts = new Map<AssetKind, number>();
  for (const asset of matchesQuery(data, query).assets) {
    const kind = getKind(asset);
    if (kind) counts.set(kind, (counts.get(kind) ?? 0) + 1);
  }
  return counts;
}

/** 검색을 시작하면 고른 종류를 풀고 전체에서 찾는다. */
export function setQuery(filter: AssetFilter, query: string): AssetFilter {
  return filter.query.trim() === '' && query.trim() !== ''
    ? { query, kind: ALL }
    : { ...filter, query };
}
