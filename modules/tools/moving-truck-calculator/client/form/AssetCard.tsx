import { cn } from '@/shared/ui/class-names';
import { getMoverBoxUse } from '../../domain/box-groups.ts';
import { formatSize } from '../../ui/calculator/format.ts';
import { assetTarget } from '../../ui/calculator/screen-targets.ts';
import type { Asset } from './asset-catalog.ts';
import { AssetImage } from './AssetImage.tsx';

export interface AssetCount {
  added: number;
  unmeasured: number;
}

/** 크기로 고르는 박스와 브랜드로 찾은 짐에만 설명을 붙인다. */
function describeAsset(asset: Asset): string | null {
  if (asset.kind === 'box') return formatSize(asset.variant.size);
  if (!asset.brand) return null;
  const count = asset.item.variants.filter(
    ({ brand }) => brand === asset.brand
  ).length;
  return `${asset.brand} 예시 ${count}개`;
}

/** 짐 한 종류의 그림 카드. 누르면 크기와 수량을 정한다. */
export function AssetCard({
  asset,
  count,
  immediate,
  onPick,
}: {
  asset: Asset;
  count: AssetCount | undefined;
  /** 첫 화면에 보이는 카드. */
  immediate?: boolean;
  onPick: () => void;
}) {
  const detail = describeAsset(asset);
  const use = asset.kind === 'box' ? getMoverBoxUse(asset.variant.id) : null;
  return (
    <button
      type="button"
      {...assetTarget(asset.key)}
      onClick={onPick}
      className="relative flex h-full w-full cursor-pointer flex-col rounded-xl border border-hairline bg-canvas p-1.5 text-start transition-colors outline-none hover:border-hairline-strong focus:border-primary focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-cream-soft disabled:cursor-not-allowed disabled:opacity-50"
    >
      <AssetImage
        itemId={asset.item?.id ?? null}
        variantId={asset.kind === 'item' ? asset.variantId : asset.variant.id}
        immediate={immediate}
        className="aspect-4/3 w-full rounded-lg bg-asset-tile object-contain p-1"
      />
      <span className="flex flex-col gap-0.5 px-1 pt-1.5 pb-1">
        <span className="text-body-sm leading-snug font-semibold break-keep wrap-anywhere">
          {asset.kind === 'item'
            ? asset.item.name
            : asset.variant.label.replace(' (예시)', '')}{' '}
        </span>
        {detail ? (
          <span className="text-caption leading-snug text-muted-foreground tabular-nums break-keep">
            {detail}{' '}
          </span>
        ) : null}
        {use ? (
          <span className="text-caption leading-snug text-muted-foreground break-keep">
            {use}{' '}
          </span>
        ) : null}
      </span>
      {count ? (
        <span
          className={cn(
            'absolute end-2.5 top-2.5 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums',
            count.added > 0
              ? 'bg-primary-action text-on-primary-action'
              : 'bg-ink text-canvas'
          )}
        >
          {count.added > 0
            ? `${count.added}개 담음`
            : `미측정 ${count.unmeasured}개`}
        </span>
      ) : null}
    </button>
  );
}
