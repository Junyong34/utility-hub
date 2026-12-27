import {
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { Plus } from 'lucide-react';
import { flushSync } from 'react-dom';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { useDismissOnBack } from '@/shared/ui/use-dismiss-on-back';
import { getMoverBoxUse } from '../../domain/box-groups.ts';
import {
  findPackingHint,
  type PackingHint,
} from '../../domain/catalog-search.ts';
import type {
  InventoryDraft,
  InventoryRow,
  MovingDataSet,
} from '../../domain/types.ts';
import {
  focusTarget,
  selectAsset,
} from '../../ui/calculator/screen-targets.ts';
import {
  ALL,
  ASSET_KINDS,
  INITIAL_FILTER,
  countKinds,
  findAssets,
  listShelves,
  setQuery,
  type Asset,
  type AssetFilter,
} from './asset-catalog.ts';
import { AssetCard, type AssetCount } from './AssetCard.tsx';
import { AssetConfig } from './AssetConfig.tsx';
import { AssetRail } from './AssetRail.tsx';
import { KindChips } from './KindChips.tsx';

/** 나머지 종류까지 다 펼치면 담은 짐이 너무 아래로 밀린다. */
const FIRST_SHELVES = 3;
/** 첫 화면의 한 줄에 보이는 카드 수. */
const FIRST_CARDS = 3;

const PACKING_HINTS: Record<PackingHint, string> = {
  installed:
    '설치된 가전은 집에 두고 가는지, 설치 업체가 따로 옮기는지 먼저 확인해 주세요. 따로 옮기면 직접 입력에서 ‘별도 운송’을 켜면 차량 계산에서 빠져요.',
  boxed:
    '작은 짐은 박스에 담아 박스 수로 계산해요. ‘박스’에서 크기를 골라 주세요.',
};

/** 글자마다 결과와 3D까지 다시 렌더하지 않도록 검색 상태는 안에 두고 바꾸는 길만 연다. */
export interface AssetPickerHandle {
  setFilter: (filter: AssetFilter) => void;
}

export interface AssetPickerProps {
  data: MovingDataSet;
  draft: InventoryDraft;
  pickerRef: Ref<AssetPickerHandle>;
  /** 카드 대신 크기와 수량을 정하고 있는 짐. */
  picked: Asset | null;
  onPick: (asset: Asset | null) => void;
  /** 담지 못하면 이유를 돌려준다. */
  onAdd: (row: InventoryRow) => string | null;
  /** 무게와 자세까지 입력하는 창을 연다. */
  onEditDetails: (row: InventoryRow) => void;
  onAddCustom: () => void;
  onAddFromQuery: (query: string) => void;
  /** 준비한 규격에 없는 박스를 직접 입력한다. */
  onAddOwnBox: () => void;
  onEnterBoxes: () => void;
  onViewItems: () => void;
}

function countAssets({
  rows,
  unmeasured,
}: InventoryDraft): Map<string, AssetCount> {
  const counts = new Map<string, AssetCount>();
  const add = (
    key: string | null,
    field: keyof AssetCount,
    quantity: number
  ) => {
    if (!key) return;
    const count = counts.get(key) ?? { added: 0, unmeasured: 0 };
    counts.set(key, { ...count, [field]: count[field] + quantity });
  };
  for (const row of rows)
    add(
      row.kind === 'item' ? row.itemId : row.variantId,
      'added',
      row.quantity
    );
  for (const { itemId, quantity } of unmeasured)
    add(itemId, 'unmeasured', quantity);
  return counts;
}

/** 짐을 그림으로 찾고, 고른 자리에서 크기와 수량을 정해 담는다. */
export function AssetPicker({
  data,
  draft,
  pickerRef,
  picked,
  onPick,
  onAdd,
  onEditDetails,
  onAddCustom,
  onAddFromQuery,
  onAddOwnBox,
  onEnterBoxes,
  onViewItems,
}: AssetPickerProps) {
  const id = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const configHeadingRef = useRef<HTMLHeadingElement>(null);
  const [showAllShelves, setShowAllShelves] = useState(false);
  const [filter, setFilter] = useState(INITIAL_FILTER);
  useImperativeHandle(pickerRef, () => ({ setFilter }), []);

  const query = filter.query.trim();
  const { assets, similar } = findAssets(data, filter);
  const kindCounts = countKinds(data, query);
  const kindLabel = ASSET_KINDS.find(({ id }) => id === filter.kind)?.label;
  const packingHint = findPackingHint(query);
  const showShelves = query === '' && filter.kind === ALL;
  const showBoxes = query === '' && filter.kind === 'box';
  const counts = countAssets(draft);
  const allShelves = showShelves ? listShelves(data) : [];
  const shelves = showAllShelves
    ? allShelves
    : allShelves.slice(0, FIRST_SHELVES);

  const pick = (asset: Asset) => {
    flushSync(() => onPick(asset));
    configHeadingRef.current?.focus({ preventScroll: true });
    configHeadingRef.current?.scrollIntoView({ block: 'nearest' });
  };
  const showCards = () => {
    if (!picked) return;
    flushSync(() => onPick(null));
    const card = sectionRef.current?.querySelector<HTMLElement>(
      selectAsset(picked.key)
    );
    card?.focus({ preventScroll: true });
    card?.scrollIntoView({ block: 'center', inline: 'nearest' });
  };
  useDismissOnBack(picked !== null, showCards);

  const showKind = (kind: AssetFilter['kind']) => {
    flushSync(() => setFilter({ ...filter, kind }));
    resultHeadingRef.current?.focus({ preventScroll: true });
    resultHeadingRef.current?.scrollIntoView({ block: 'nearest' });
  };
  const add = (row: InventoryRow) => {
    const error = onAdd(row);
    if (!error) showCards();
    return error;
  };
  const closeOnEscape = (event: KeyboardEvent<HTMLElement>) => {
    if (
      event.key !== 'Escape' ||
      event.defaultPrevented ||
      event.nativeEvent.isComposing ||
      !event.currentTarget.contains(event.target as Node)
    )
      return;
    event.preventDefault();
    showCards();
  };

  const renderCards = (
    cards: readonly Asset[],
    className?: string,
    immediateCount = 0
  ) =>
    cards.map((asset, index) => (
      <li key={asset.key} className={cn('min-w-0', className)}>
        <AssetCard
          asset={asset}
          count={counts.get(asset.key)}
          immediate={index < immediateCount}
          onPick={() => pick(asset)}
        />
      </li>
    ));

  return (
    <section
      ref={sectionRef}
      aria-label="짐 고르기"
      className="@container/assets min-w-0"
    >
      {picked ? (
        <div onKeyDown={closeOnEscape}>
          <AssetConfig
            key={`${picked.key}:${picked.kind === 'item' ? picked.variantId : ''}`}
            asset={picked}
            data={data}
            headingRef={configHeadingRef}
            onAdd={add}
            onEditDetails={onEditDetails}
            onBack={showCards}
          />
        </div>
      ) : null}

      {/* 크기를 정하고 돌아와도 넘기던 자리가 남도록 숨기기만 한다. */}
      <div className={cn('flex min-w-0 flex-col gap-3', picked && 'hidden')}>
        <div className="flex flex-col gap-1.5 lg:gap-0">
          <div className="flex items-center justify-between lg:-mt-2 lg:min-h-11">
            <Label htmlFor={`${id}search`}>짐 검색</Label>
            {draft.rows.length > 0 || draft.unmeasured.length > 0 ? (
              <Button
                type="button"
                className="hidden h-11 px-2 underline underline-offset-4 lg:inline-flex"
                variant="ghost"
                onClick={onViewItems}
              >
                {draft.rows.length ? '담은 짐 보기' : '미측정 짐 보기'}
              </Button>
            ) : null}
          </div>
          <Input
            id={`${id}search`}
            {...focusTarget('search')}
            type="search"
            autoComplete="off"
            placeholder="예: 소파, 자코모, 75인치 TV"
            value={filter.query}
            onChange={event => setFilter(setQuery(filter, event.target.value))}
          />
        </div>
        <KindChips
          value={filter.kind}
          isEmpty={kind => kind !== ALL && !kindCounts.has(kind)}
          onChange={kind => setFilter({ ...filter, kind })}
        />

        <p
          aria-live="polite"
          className="text-caption text-muted-foreground break-keep empty:hidden"
        >
          {query === '' || assets.length === 0
            ? null
            : similar
              ? '정확히 맞는 짐이 없어 비슷한 품목을 보여드려요.'
              : `검색한 짐 ${assets.length}종`}
        </p>

        {packingHint ? (
          <div className="flex flex-col items-start gap-2 rounded-xl bg-surface p-3 text-sm leading-relaxed break-keep">
            <p>{PACKING_HINTS[packingHint]}</p>
            {packingHint === 'boxed' ? (
              <Button
                type="button"
                variant="onCream"
                className="min-h-11"
                onClick={onEnterBoxes}
              >
                박스 고르기
              </Button>
            ) : null}
          </div>
        ) : null}

        {showShelves
          ? shelves.map(({ kind, label, assets: cards }, index) => (
              <AssetRail
                key={kind}
                label={label}
                onShowAll={() => showKind(kind)}
              >
                {renderCards(
                  cards,
                  'snap-start',
                  index < FIRST_SHELVES ? FIRST_CARDS : 0
                )}
              </AssetRail>
            ))
          : null}

        {query === '' && kindLabel ? (
          <div className="flex min-h-11 items-center justify-between gap-2">
            <h3
              ref={resultHeadingRef}
              {...(showBoxes ? focusTarget('box-picker') : {})}
              tabIndex={-1}
              className="scroll-mt-24 text-sm font-semibold outline-none"
            >
              {showBoxes ? '박스 고르기' : kindLabel}{' '}
              <span className="font-medium text-muted-foreground tabular-nums">
                {assets.length}
              </span>
            </h3>
            <Button
              type="button"
              variant="ghost"
              className="h-11 px-2 text-caption"
              onClick={() => setFilter({ ...filter, kind: ALL })}
            >
              모든 종류 보기
            </Button>
          </div>
        ) : null}

        {showBoxes ? (
          <>
            <CardGroup
              title="이사업체에서 많이 쓰는 크기"
              description="업체마다 크기가 조금씩 달라요. 정해진 업체가 있으면 확인해 주세요."
            >
              {renderCards(assets.filter(({ key }) => getMoverBoxUse(key)))}
            </CardGroup>
            <CardGroup title="다른 박스">
              {renderCards(assets.filter(({ key }) => !getMoverBoxUse(key)))}
            </CardGroup>
          </>
        ) : !showShelves && assets.length > 0 ? (
          <CardGrid>{renderCards(assets)}</CardGrid>
        ) : null}

        {assets.length === 0 && !packingHint ? (
          <p className="rounded-xl bg-surface p-4 text-sm leading-relaxed break-keep">
            찾는 짐이 없어요. 품목 이름만 검색하거나, 검색어를 이름으로 바로
            추가할 수 있어요.
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {showShelves ? (
            <Button
              type="button"
              variant="cream"
              className="min-h-11 flex-1"
              aria-expanded={showAllShelves}
              onClick={() => setShowAllShelves(open => !open)}
            >
              {showAllShelves
                ? '종류 접기'
                : `종류 ${allShelves.length - FIRST_SHELVES}개 더 보기`}
            </Button>
          ) : null}
          {assets.length === 0 && filter.kind !== ALL ? (
            <Button
              type="button"
              variant="onCream"
              className="min-h-11"
              onClick={() => setFilter({ ...filter, kind: ALL })}
            >
              전체에서 찾기
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            className="h-auto min-h-11 max-w-full py-2 text-start whitespace-normal wrap-anywhere"
            onClick={
              showBoxes
                ? onAddOwnBox
                : query === ''
                  ? onAddCustom
                  : () => onAddFromQuery(query)
            }
          >
            <Plus aria-hidden="true" />
            {showBoxes
              ? '다른 크기 박스'
              : query === ''
                ? '직접 입력'
                : `${query} 직접 추가`}
          </Button>
        </div>
      </div>
    </section>
  );
}

function CardGrid({ children }: { children: ReactNode }) {
  return (
    <ul className="grid grid-cols-2 gap-2 @[28rem]/assets:grid-cols-3 @[40rem]/assets:grid-cols-4">
      {children}
    </ul>
  );
}

function CardGroup({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-col gap-0.5">
        <h4 id={id} className="text-sm font-semibold">
          {title}
        </h4>
        {description ? (
          <p className="text-xs leading-relaxed text-muted-foreground break-keep">
            {description}
          </p>
        ) : null}
      </div>
      <CardGrid>{children}</CardGrid>
    </section>
  );
}
