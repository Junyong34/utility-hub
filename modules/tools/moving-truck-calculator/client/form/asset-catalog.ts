import { groupBoxes } from '../../domain/box-groups.ts';
import { searchCatalog } from '../../domain/catalog-search.ts';
import { getItemKind, type ItemKind } from '../../domain/item-kinds.ts';
import { ITEMS } from '../../domain/items.ts';
import type {
  ItemDefinition,
  ItemVariant,
  MovingDataSet,
  SpaceId,
  TransportUnit,
} from '../../domain/types.ts';

export const ALL = 'all';

export type AssetKind = ItemKind | 'box';

export interface AssetFilter {
  query: string;
  spaceId: SpaceId | typeof ALL;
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

export const INITIAL_FILTER: AssetFilter = {
  query: '',
  spaceId: ALL,
  kind: ALL,
};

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

function matchesQuery(
  data: MovingDataSet,
  query: string
): AssetResult & { searched: boolean } {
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
    const { movers, paper, others } = groupBoxes(data.boxPresets);
    return {
      searched: false,
      similar: false,
      assets: [
        ...data.items.map(item => toItem(item)),
        ...movers.map(({ variant }) => toBox(variant)),
        ...[...paper, ...others].map(toBox),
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
  const similar = cards.size === 0 && alternatives.length > 0;
  return {
    searched: true,
    similar,
    assets: similar
      ? alternatives.map(item => toItem(item))
      : [...cards.values()],
  };
}

function getKind(asset: Asset): AssetKind | null {
  return asset.kind === 'box' ? 'box' : getItemKind(asset.item.id);
}

function isInSpace(asset: Asset, spaceId: AssetFilter['spaceId']): boolean {
  return spaceId === ALL || asset.item?.spaceId === spaceId;
}

export function findAssets(
  data: MovingDataSet,
  { query, spaceId, kind }: AssetFilter
): AssetResult {
  const { assets, similar } = matchesQuery(data, query);
  const shown = assets.filter(
    asset =>
      isInSpace(asset, spaceId) && (kind === ALL || getKind(asset) === kind)
  );
  return { assets: shown, similar: similar && shown.length > 0 };
}

/** 지금 공간과 검색어에서 종류마다 몇 개가 남는지 센다. */
export function countKinds(
  data: MovingDataSet,
  { query, spaceId }: AssetFilter
): Map<AssetKind, number> {
  const counts = new Map<AssetKind, number>();
  for (const asset of matchesQuery(data, query).assets) {
    const kind = getKind(asset);
    if (kind && isInSpace(asset, spaceId))
      counts.set(kind, (counts.get(kind) ?? 0) + 1);
  }
  return counts;
}

/** 새 공간에 없는 종류를 골라 둔 상태면 종류를 푼다. */
export function setSpace(
  data: MovingDataSet,
  filter: AssetFilter,
  spaceId: AssetFilter['spaceId']
): AssetFilter {
  const next = { ...filter, spaceId };
  return next.kind === ALL || countKinds(data, next).has(next.kind)
    ? next
    : { ...next, kind: ALL };
}

export function setKind(
  filter: AssetFilter,
  kind: AssetFilter['kind']
): AssetFilter {
  return { ...filter, kind, spaceId: kind === 'box' ? ALL : filter.spaceId };
}

export function setQuery(filter: AssetFilter, query: string): AssetFilter {
  return filter.query.trim() === '' && query.trim() !== ''
    ? { query, spaceId: ALL, kind: ALL }
    : { ...filter, query };
}
