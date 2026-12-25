import { useId, useState } from 'react';
import { ChevronDown, Plus } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import { groupBoxes } from '../../domain/box-groups.ts';
import type { ItemVariant } from '../../domain/types.ts';
import { formatSize } from '../../ui/calculator/format.ts';
import { getBoxImage } from './asset-catalog.ts';
import { AssetImage } from './AssetImage.tsx';

interface BoxCatalogProps {
  presets: ItemVariant[];
  /** 규격마다 담은 수량. */
  counts: ReadonlyMap<string, number>;
  onAdd: (preset: ItemVariant) => void;
}

/** 짐 검색의 박스 카테고리. 이사업체에서 많이 쓰는 크기를 먼저 보여준다. */
export function BoxCatalog({ presets, counts, onAdd }: BoxCatalogProps) {
  const id = useId();
  const [showOthers, setShowOthers] = useState(false);
  const { movers, paper, others } = groupBoxes(presets);
  const renderCard = (preset: ItemVariant, use?: string) => (
    <li key={preset.id} className="min-w-0">
      <BoxCard
        preset={preset}
        use={use}
        count={counts.get(preset.id) ?? 0}
        onAdd={() => onAdd(preset)}
      />
    </li>
  );

  return (
    <div className="flex min-w-0 flex-col gap-5 p-3">
      <section
        aria-labelledby={`${id}movers`}
        className="flex min-w-0 flex-col gap-2"
      >
        <div className="flex flex-col gap-0.5">
          <h4 id={`${id}movers`} className="text-sm font-semibold">
            이사업체에서 많이 쓰는 크기
          </h4>
          <p className="text-xs leading-relaxed text-muted-foreground break-keep">
            업체마다 크기가 조금씩 달라요. 정해진 업체가 있으면 확인해 주세요.
          </p>
        </div>
        <ul className="flex flex-col gap-1.5">
          {movers.map(({ variant, use }) => renderCard(variant, use))}
        </ul>
      </section>

      <section
        aria-labelledby={`${id}paper`}
        className="flex min-w-0 flex-col gap-2"
      >
        <h4 id={`${id}paper`} className="text-sm font-semibold">
          직접 포장할 때 쓰는 종이 박스
        </h4>
        <ul className="grid grid-cols-2 gap-1.5">
          {paper.map(preset => renderCard(preset))}
        </ul>
      </section>

      <div className="flex min-w-0 flex-col gap-2">
        <Button
          type="button"
          variant="ghost"
          aria-expanded={showOthers}
          aria-controls={`${id}others`}
          className="min-h-11 justify-between px-2 text-caption font-semibold"
          onClick={() => setShowOthers(open => !open)}
        >
          <span>
            다른 플라스틱 박스 {others.length}종{' '}
            {showOthers ? '접기' : '더 보기'}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              'size-4 shrink-0 transition-transform motion-reduce:transition-none',
              showOthers && 'rotate-180'
            )}
          />
        </Button>
        <ul
          id={`${id}others`}
          hidden={!showOthers}
          className={cn('grid-cols-2 gap-1.5', showOthers && 'grid')}
        >
          {showOthers ? others.map(preset => renderCard(preset)) : null}
        </ul>
      </div>
    </div>
  );
}

/** 쓰임새를 주면 한 줄을 다 쓰는 큰 카드로 그린다. */
function BoxCard({
  preset,
  use,
  count,
  onAdd,
}: {
  preset: ItemVariant;
  use?: string;
  count: number;
  onAdd: () => void;
}) {
  const id = useId();
  return (
    <button
      type="button"
      aria-label={`${preset.label} 박스 정보 입력`}
      aria-describedby={id}
      onClick={onAdd}
      className={cn(
        'flex h-full w-full min-w-0 cursor-pointer rounded-lg border border-hairline bg-canvas p-2 text-start transition-colors outline-none hover:bg-cream-soft/60 focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-cream-soft disabled:cursor-not-allowed disabled:opacity-50',
        use ? 'items-center gap-3' : 'flex-col gap-1.5'
      )}
    >
      <AssetImage
        src={getBoxImage(preset.id)}
        className={cn(
          'shrink-0 rounded-md bg-cream-soft object-contain p-1',
          use ? 'h-16 w-20' : 'h-16 w-full'
        )}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-body-sm font-semibold break-keep wrap-anywhere">
          {preset.label.replace(' (예시)', '')}
        </span>
        <span id={id} className="flex flex-col gap-0.5">
          <span
            className={cn(
              'tabular-nums break-keep',
              use
                ? 'text-body-sm font-medium'
                : 'text-caption text-muted-foreground'
            )}
          >
            {formatSize(preset.size)}
          </span>
          {use ? (
            <span className="text-caption text-muted-foreground break-keep">
              {use}
            </span>
          ) : null}
          {count > 0 ? (
            <span className="text-caption font-semibold text-primary-deep tabular-nums dark:text-primary">
              {count}개 담음
            </span>
          ) : null}
        </span>
      </span>
      {use ? (
        <Plus
          aria-hidden="true"
          className="me-1 size-4 shrink-0 text-primary-deep dark:text-primary"
        />
      ) : null}
    </button>
  );
}
