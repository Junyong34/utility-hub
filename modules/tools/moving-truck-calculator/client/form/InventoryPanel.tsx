import { useId, useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import {
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import {
  findPackingHint,
  searchCatalog,
  type PackingHint,
} from '../../domain/catalog-search.ts';
import {
  formatPresetWidthRange,
  getSizePresets,
  type ItemSizePreset,
} from '../../domain/size-presets.ts';
import type {
  InventoryDraft,
  InventoryIssue,
  InventoryRow,
  ItemDefinition,
  ItemVariant,
  MovingDataSet,
  SpaceId,
} from '../../domain/types.ts';
import { formatKg, formatSize } from '../../ui/calculator/format.ts';
import {
  SPACES,
  getRowLabel,
  getSpaceLabel,
} from '../../ui/calculator/spaces.ts';
import { ItemVariantPicker, VariantResults } from './CatalogResults.tsx';
import {
  MAX_ROW_QUANTITY,
  MIN_ROW_QUANTITY,
  hasPossibleWasherDuplicate,
} from './draft-editing.ts';
import { QuantityInput } from './QuantityInput.tsx';

export type BoxChoice = InventoryDraft['boxState'];

export interface ListNotice {
  text: string;
  tone: 'info' | 'error';
  onUndo?: () => void;
}

export interface BrowseState {
  spaceId: SpaceId;
  query: string;
  /** 규격을 고르고 있는 품목. */
  itemId: string | null;
}

interface InventoryPanelProps {
  data: MovingDataSet;
  draft: InventoryDraft;
  issues: InventoryIssue[];
  browse: BrowseState;
  onBrowse: (browse: BrowseState) => void;
  boxChoice: BoxChoice;
  onBoxChoice: (choice: BoxChoice) => void;
  notice: ListNotice | null;
  undoRef: RefObject<HTMLButtonElement | null>;
  onOpenAssets: () => void;
  onAddVariant: (item: ItemDefinition, variant: ItemVariant) => void;
  onAddOwnSize: (item: ItemDefinition) => void;
  onAddPreset: (item: ItemDefinition, preset: ItemSizePreset) => void;
  onAddCustom: () => void;
  onAddFromQuery: (query: string) => void;
  onAddBox: (preset: ItemVariant | null) => void;
  onEnterBoxes: () => void;
  onViewItems: () => void;
  onEditRow: (rowId: string) => void;
  onRemoveRow: (rowId: string) => void;
  onQuantity: (rowId: string, quantity: number) => void;
  onToggleDisposal: (rowId: string) => void;
  onToggleSeparate: (rowId: string) => void;
  onMeasureUnmeasured: (id: string) => void;
  onRemoveUnmeasured: (id: string) => void;
  onUnmeasuredQuantity: (id: string, quantity: number) => void;
}

const BOX_OPTIONS = [
  { value: 'entered', label: '박스 입력' },
  { value: 'none', label: '잔짐 없음' },
  { value: 'unknown', label: '아직 모름' },
] as const;

export const PACKING_HINTS: Record<PackingHint, string> = {
  installed:
    '설치된 가전은 집에 두고 가는지, 설치 업체가 따로 옮기는지 먼저 확인해 주세요. 따로 옮기면 직접 입력에서 ‘별도 운송’을 켜면 차량 계산에서 빠져요.',
  boxed:
    '작은 짐은 박스에 담아 박스 수로 계산해요. 아래 ‘잔짐 박스’에서 넣어 주세요.',
};

export function InventoryPanel({
  data,
  draft,
  issues,
  browse,
  onBrowse,
  boxChoice,
  onBoxChoice,
  notice,
  undoRef,
  onOpenAssets,
  onAddVariant,
  onAddOwnSize,
  onAddPreset,
  onAddCustom,
  onAddFromQuery,
  onAddBox,
  onEnterBoxes,
  onViewItems,
  onMeasureUnmeasured,
  onRemoveUnmeasured,
  onUnmeasuredQuantity,
  ...rowActions
}: InventoryPanelProps) {
  const id = useId();
  const cardsRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [showDanpla, setShowDanpla] = useState(false);

  const query = browse.query.trim();
  const found = searchCatalog(data, query);
  const items =
    query === ''
      ? data.items.filter(item => item.spaceId === browse.spaceId)
      : found.items;
  const alternatives = query === '' ? [] : found.alternatives;
  const pickedItem = data.items.find(({ id }) => id === browse.itemId);
  const packingHint = findPackingHint(query);
  const itemRows = draft.rows.filter(row => row.kind === 'item');
  const boxRows = draft.rows.filter(row => row.kind === 'box');

  const itemCounts = new Map<string, number>();
  const spaceCounts = new Map<SpaceId, number>();
  for (const row of itemRows) {
    if (row.itemId)
      itemCounts.set(
        row.itemId,
        (itemCounts.get(row.itemId) ?? 0) + row.quantity
      );
    spaceCounts.set(
      row.spaceId,
      (spaceCounts.get(row.spaceId) ?? 0) + row.quantity
    );
  }
  const unmeasuredCounts = new Map<string, number>();
  for (const item of draft.unmeasured) {
    if (item.itemId)
      unmeasuredCounts.set(
        item.itemId,
        (unmeasuredCounts.get(item.itemId) ?? 0) + item.quantity
      );
    spaceCounts.set(
      item.spaceId,
      (spaceCounts.get(item.spaceId) ?? 0) + item.quantity
    );
  }
  const variantCounts = new Map<string, number>();
  for (const row of draft.rows)
    if (row.variantId)
      variantCounts.set(
        row.variantId,
        (variantCounts.get(row.variantId) ?? 0) + row.quantity
      );
  const variantLabels = new Map(
    [...data.items.flatMap(item => item.variants), ...data.boxPresets].map(
      variant => [variant.id, variant.label]
    )
  );

  const paperBoxes = data.boxPresets.filter(
    preset => !preset.id.startsWith('danpla-')
  );
  const danplaBoxes = data.boxPresets.filter(preset =>
    preset.id.startsWith('danpla-')
  );
  const totalAddedItems = itemRows.reduce((sum, row) => sum + row.quantity, 0);

  const addItem = (item: ItemDefinition) => {
    if (item.variants.length > 1) onBrowse({ ...browse, itemId: item.id });
    else if (item.variants.length === 1) onAddVariant(item, item.variants[0]);
    else onAddOwnSize(item);
  };
  const closePicker = () => {
    flushSync(() => onBrowse({ ...browse, itemId: null }));
    cardsRef.current
      ?.querySelector<HTMLElement>(`[data-item="${browse.itemId}"]`)
      ?.focus();
  };
  const focusSearch = () => {
    if (browse.itemId !== null) {
      flushSync(() => onBrowse({ ...browse, itemId: null }));
    }
    const input = searchInputRef.current;
    if (!input) return;
    input.scrollIntoView({ block: 'center' });
    input.focus({ preventScroll: true });
    input.select();
  };
  const searchAnnouncement =
    query === ''
      ? ''
      : items.length === 0 && found.variants.length > 0
        ? `검색한 규격 ${found.variants.length}개를 찾았어요.`
        : alternatives.length > 0 && items.length + found.variants.length === 0
          ? `일치하는 품목은 없지만 비슷한 품목 ${alternatives.length}개를 찾았어요.`
          : `품목 ${items.length}개, 규격 ${found.variants.length}개를 찾았어요.`;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <section aria-label="짐 고르기" className="flex min-w-0 flex-col gap-3">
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
            ref={searchInputRef}
            id={`${id}search`}
            data-focus="search"
            type="search"
            autoComplete="off"
            placeholder="예: 삼성 냉장고, 75인치 TV"
            value={browse.query}
            onChange={event =>
              onBrowse({
                ...browse,
                query: event.target.value,
                itemId: null,
              })
            }
          />
        </div>
        <Button
          type="button"
          variant="cream"
          data-open-assets
          aria-haspopup="dialog"
          className="h-11 w-full"
          onClick={onOpenAssets}
        >
          <LayoutGrid aria-hidden="true" />
          그림 보고 고르기
        </Button>

        <div className="@container/catalog flex w-full min-w-0 flex-col overflow-hidden rounded-xl border border-hairline bg-canvas">
          <div
            role="group"
            aria-label="공간"
            className="grid grid-cols-4 gap-1 border-b border-hairline bg-surface p-1.5 @[26rem]/catalog:grid-cols-8"
          >
            {SPACES.map(space => {
              const active = query === '' && space.id === browse.spaceId;
              const spaceCount = spaceCounts.get(space.id) ?? 0;
              return (
                <button
                  key={space.id}
                  type="button"
                  data-space={space.id}
                  aria-pressed={active}
                  aria-label={
                    spaceCount > 0
                      ? `${space.label} (${spaceCount}개 담음)`
                      : space.label
                  }
                  onClick={() =>
                    onBrowse({ spaceId: space.id, query: '', itemId: null })
                  }
                  className={cn(
                    'flex min-h-11 min-w-0 cursor-pointer flex-wrap items-center justify-center gap-1 rounded-lg px-1 py-1 text-[13px] leading-tight transition-colors outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50',
                    active
                      ? 'bg-canvas font-semibold text-foreground shadow-2xs ring-1 ring-inset ring-primary/60'
                      : 'font-medium text-muted-foreground hover:bg-canvas/60 hover:text-foreground'
                  )}
                >
                  <span>{space.label}</span>
                  {spaceCount > 0 ? (
                    <span
                      aria-hidden="true"
                      className="rounded-full bg-cream px-1.5 text-micro font-semibold text-primary-deep tabular-nums dark:bg-primary/20 dark:text-primary"
                    >
                      {spaceCount}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {pickedItem ? (
            <ItemVariantPicker
              key={pickedItem.id}
              item={pickedItem}
              counts={variantCounts}
              sizePresets={getSizePresets(pickedItem.id)}
              onPickPreset={preset => onAddPreset(pickedItem, preset)}
              onAdd={variant => onAddVariant(pickedItem, variant)}
              onAddOwnSize={() => onAddOwnSize(pickedItem)}
              onBack={closePicker}
            />
          ) : (
            <div ref={cardsRef} className="flex min-w-0 flex-col">
              <p aria-live="polite" className="sr-only">
                {searchAnnouncement}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline-soft bg-canvas px-3 py-1.5">
                <span className="text-caption text-muted-foreground tabular-nums">
                  {query === ''
                    ? `${getSpaceLabel(browse.spaceId)} · ${items.length}종`
                    : '검색 결과'}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 px-3 text-xs"
                  onClick={onAddCustom}
                >
                  <Plus aria-hidden="true" />
                  직접 입력
                </Button>
              </div>

              {packingHint ? (
                <div className="flex flex-col items-start gap-2 border-b border-hairline-soft bg-surface p-3 text-sm leading-relaxed break-keep">
                  <p>{PACKING_HINTS[packingHint]}</p>
                  {packingHint === 'boxed' ? (
                    <Button
                      type="button"
                      variant="onCream"
                      className="min-h-11"
                      onClick={onEnterBoxes}
                    >
                      잔짐 박스 입력으로 이동
                    </Button>
                  ) : null}
                </div>
              ) : null}

              {items.length > 0 ? (
                <ul className="divide-y divide-hairline-soft @[28rem]/catalog:grid @[28rem]/catalog:grid-cols-2 @[28rem]/catalog:gap-2 @[28rem]/catalog:divide-y-0 @[28rem]/catalog:p-2">
                  {items.map(item => (
                    <li key={item.id} className="min-w-0">
                      <ItemRow
                        item={item}
                        count={itemCounts.get(item.id) ?? 0}
                        unmeasuredCount={unmeasuredCounts.get(item.id) ?? 0}
                        showSpace={query !== ''}
                        onAdd={() => addItem(item)}
                      />
                    </li>
                  ))}
                </ul>
              ) : null}

              {alternatives.length > 0 ? (
                <div className="flex min-w-0 flex-col gap-2 border-t border-hairline-soft p-3">
                  <div className="flex flex-col gap-0.5">
                    <h3 className="text-sm font-semibold">비슷한 품목</h3>
                    <p className="text-xs text-muted-foreground break-keep">
                      정확히 맞는 품목은 없지만 대안으로 직접 담아 볼 수 있어요.
                    </p>
                  </div>
                  <ul className="divide-y divide-hairline-soft overflow-hidden rounded-lg border border-hairline bg-canvas @[28rem]/catalog:grid @[28rem]/catalog:grid-cols-2 @[28rem]/catalog:gap-2 @[28rem]/catalog:divide-y-0 @[28rem]/catalog:border-0 @[28rem]/catalog:p-0">
                    {alternatives.map(item => (
                      <li key={item.id} className="min-w-0">
                        <ItemRow
                          item={item}
                          count={itemCounts.get(item.id) ?? 0}
                          unmeasuredCount={unmeasuredCounts.get(item.id) ?? 0}
                          showSpace
                          onAdd={() => addItem(item)}
                        />
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {found.variants.length > 0 ? (
                <div className="border-t border-hairline-soft p-3">
                  <VariantResults
                    key={query}
                    matches={found.variants}
                    counts={variantCounts}
                    onAdd={({ item, variant }) =>
                      item ? onAddVariant(item, variant) : onAddBox(variant)
                    }
                  />
                </div>
              ) : null}

              {items.length + found.variants.length + alternatives.length ===
                0 && !packingHint ? (
                <div className="flex flex-col items-start gap-3 bg-surface p-4 text-sm leading-relaxed break-keep">
                  <p>
                    {query === ''
                      ? '이 공간에 준비한 품목이 없어요. 직접 입력해 주세요.'
                      : '찾는 짐이 없어요. 품목 이름만 검색하거나, 검색어를 이름으로 바로 추가할 수 있어요.'}
                  </p>
                  {query !== '' ? (
                    <Button
                      type="button"
                      variant="cream"
                      className="h-auto min-h-11 max-w-full py-2 text-start whitespace-normal wrap-anywhere"
                      onClick={() => onAddFromQuery(query)}
                    >
                      <Plus aria-hidden="true" />
                      {query} 직접 추가
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
          )}
        </div>
      </section>

      <section
        aria-labelledby={`${id}list`}
        className="flex min-w-0 flex-col gap-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3
              id={`${id}list`}
              data-focus="items"
              tabIndex={-1}
              className="text-base font-semibold outline-none"
            >
              담은 짐
            </h3>
            {totalAddedItems > 0 ? (
              <span className="rounded-full bg-cream px-2 py-0.5 text-xs font-semibold text-primary-deep tabular-nums dark:bg-primary/20 dark:text-primary">
                {totalAddedItems}개
              </span>
            ) : null}
          </div>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={focusSearch}
          >
            다른 짐 검색
          </Button>
        </div>
        <div role="status">
          {notice ? (
            <div
              className={cn(
                'flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-2 text-sm',
                notice.tone === 'error'
                  ? 'border-destructive/40 text-destructive'
                  : 'border-hairline bg-surface'
              )}
            >
              <span className="py-1 break-keep">{notice.text}</span>
              {notice.onUndo ? (
                <Button
                  ref={undoRef}
                  type="button"
                  variant="onCream"
                  className="min-h-11"
                  onClick={notice.onUndo}
                >
                  실행 취소
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
        {hasPossibleWasherDuplicate(itemRows) ? (
          <p className="rounded-lg border border-hairline-strong bg-surface p-4 text-sm leading-relaxed break-keep">
            세탁건조타워와 세탁기·건조기를 함께 담았어요. 같은 제품이면 하나를
            빼고, 실제로 따로 있으면 그대로 두세요.
          </p>
        ) : null}
        {itemRows.length > 0 ? (
          <RowList
            rows={itemRows}
            variantLabels={variantLabels}
            issues={issues}
            {...rowActions}
          />
        ) : (
          <p className="rounded-xl bg-surface p-4 text-sm">
            아직 담은 가구가 없어요. 큰 가구부터 골라 보세요.
          </p>
        )}
      </section>

      {draft.unmeasured.length > 0 ? (
        <section
          aria-labelledby={`${id}unmeasured`}
          className="flex min-w-0 scroll-mt-24 flex-col gap-2.5 outline-none"
        >
          <div className="flex flex-col gap-1">
            <h3
              id={`${id}unmeasured`}
              data-focus="unmeasured"
              tabIndex={-1}
              className="text-base font-semibold outline-none"
            >
              나중에 측정할 짐
            </h3>
            <p className="text-xs leading-relaxed text-muted-foreground break-keep">
              부피와 무게, 차량 추천에서 빠져 있어요. 크기를 재서 넣으면 계산에
              반영돼요.
            </p>
          </div>
          <ul className="divide-y divide-hairline-soft overflow-hidden rounded-xl border border-hairline bg-canvas">
            {draft.unmeasured.map(item => {
              const label = `${getSpaceLabel(item.spaceId)} ${item.name}`;
              return (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-2 pe-1.5 ps-3"
                >
                  <div className="min-w-0 flex-1 basis-36 py-1">
                    <p className="text-body-sm font-medium wrap-anywhere">
                      {item.name}
                    </p>
                    <p className="text-caption text-muted-foreground break-keep wrap-break-word">
                      {getSpaceLabel(item.spaceId)} · 크기 미측정
                    </p>
                  </div>
                  <div className="ms-auto flex flex-wrap items-center gap-1">
                    <QuantityInput
                      label={`${label} 수량`}
                      value={item.quantity}
                      min={MIN_ROW_QUANTITY}
                      max={MAX_ROW_QUANTITY}
                      onCommit={quantity =>
                        onUnmeasuredQuantity(item.id, quantity)
                      }
                    />
                    <Button
                      type="button"
                      variant="cream"
                      className="min-h-11"
                      data-unmeasured-row={item.id}
                      onClick={() => onMeasureUnmeasured(item.id)}
                    >
                      크기 입력
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-lg"
                      aria-label={`${label} 삭제`}
                      onClick={() => onRemoveUnmeasured(item.id)}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section
        aria-labelledby={`${id}boxes`}
        className="flex min-w-0 flex-col gap-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3
            id={`${id}boxes`}
            data-focus="boxes"
            tabIndex={-1}
            className="scroll-mt-24 text-base font-semibold outline-none"
          >
            잔짐 박스
          </h3>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={focusSearch}
          >
            다른 짐 검색
          </Button>
        </div>
        <SegmentedControl
          label="잔짐 박스 상태"
          value={boxChoice}
          options={BOX_OPTIONS}
          onChange={onBoxChoice}
        />
        {boxChoice === 'entered' ? (
          <div className="flex min-w-0 flex-col gap-2.5">
            {boxRows.length > 0 ? (
              <RowList
                rows={boxRows}
                variantLabels={variantLabels}
                issues={issues}
                {...rowActions}
              />
            ) : (
              <p className="text-sm leading-relaxed text-muted-foreground break-keep">
                박스를 한 종류 이상 담아야 계산에 들어가요. 책처럼 무거운 박스는
                따로 담아 주세요.
              </p>
            )}
            <div className="grid grid-cols-2 gap-1.5">
              {paperBoxes.map(preset => (
                <Button
                  key={preset.id}
                  type="button"
                  variant="cream"
                  aria-label={`${preset.label} 박스 정보 입력`}
                  className="flex h-auto min-h-11 min-w-0 flex-col items-start justify-center gap-0.5 px-3 py-2 text-start whitespace-normal"
                  onClick={() => onAddBox(preset)}
                >
                  <span className="flex w-full items-center gap-1 text-caption font-semibold">
                    <Plus aria-hidden="true" className="size-3.5 shrink-0" />
                    <span className="min-w-0 break-keep">{preset.label}</span>
                  </span>
                  <span className="text-caption text-muted-foreground tabular-nums">
                    {formatSize(preset.size)}
                  </span>
                </Button>
              ))}
            </div>
            {danplaBoxes.length > 0 ? (
              <div className="flex min-w-0 flex-col gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  aria-expanded={showDanpla}
                  aria-controls={`${id}danpla`}
                  className="min-h-11 justify-between px-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
                  onClick={() => setShowDanpla(open => !open)}
                >
                  <span>
                    단프라 박스 {danplaBoxes.length}종{' '}
                    {showDanpla ? '접기' : '더 보기'}
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={cn(
                      'size-4 shrink-0 transition-transform',
                      showDanpla && 'rotate-180'
                    )}
                  />
                </Button>
                {showDanpla ? (
                  <div id={`${id}danpla`} className="grid grid-cols-2 gap-1.5">
                    {danplaBoxes.map(preset => (
                      <Button
                        key={preset.id}
                        type="button"
                        variant="cream"
                        aria-label={`${preset.label} 박스 정보 입력`}
                        className="flex h-auto min-h-11 min-w-0 flex-col items-start justify-center gap-0.5 px-3 py-2 text-start whitespace-normal"
                        onClick={() => onAddBox(preset)}
                      >
                        <span className="flex w-full items-center gap-1 text-caption font-semibold">
                          <Plus
                            aria-hidden="true"
                            className="size-3.5 shrink-0"
                          />
                          <span className="min-w-0 break-keep">
                            {preset.label}
                          </span>
                        </span>
                        <span className="text-caption text-muted-foreground tabular-nums">
                          {formatSize(preset.size)}
                        </span>
                      </Button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
            <Button
              type="button"
              variant="outline"
              className="min-h-11 self-start"
              onClick={() => onAddBox(null)}
            >
              <Plus aria-hidden="true" />
              다른 크기 박스
            </Button>
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-muted-foreground break-keep">
            {boxChoice === 'none'
              ? '박스 없이 담은 짐만 계산해요.'
              : '큰 짐만 먼저 계산해요. 박스 수를 알게 되면 여기에서 넣어 주세요.'}
          </p>
        )}
      </section>
    </div>
  );
}

function ItemRow({
  item,
  count,
  unmeasuredCount = 0,
  showSpace,
  onAdd,
}: {
  item: ItemDefinition;
  count: number;
  unmeasuredCount?: number;
  showSpace: boolean;
  onAdd: () => void;
}) {
  const id = useId();
  const [variant] = item.variants;
  const hasChoice = item.variants.length > 1;
  const presets = getSizePresets(item.id);
  const range = formatPresetWidthRange(presets);

  const hint = hasChoice
    ? `${range ? `${range} · ` : ''}예시 규격 ${item.variants.length}개`
    : variant
      ? `예시 ${formatSize(variant.size)}`
      : presets.length > 0
        ? `${range ? `${range} ` : ''}선택 · 수정`
        : '크기 직접 입력';

  const isDirectAdd = !hasChoice && Boolean(variant);
  const action = hasChoice ? '규격 고르기' : isDirectAdd ? '담기' : '크기 입력';

  return (
    <button
      type="button"
      data-item={item.id}
      aria-label={`${item.name} ${action}`}
      aria-describedby={id}
      onClick={onAdd}
      className="flex min-h-13 w-full cursor-pointer items-center justify-between gap-2 px-3 py-2.5 text-start transition-colors outline-none hover:bg-cream-soft/60 focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50 active:bg-cream-soft disabled:cursor-not-allowed disabled:opacity-50 @[28rem]/catalog:rounded-lg @[28rem]/catalog:border @[28rem]/catalog:border-hairline"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-1.5">
          <span className="min-w-0 text-body-sm font-medium break-keep wrap-anywhere">
            {item.name}
          </span>
          {count > 0 ? (
            <span className="rounded-full bg-cream px-2 py-0.5 text-micro font-semibold text-primary-deep tabular-nums dark:bg-primary/20 dark:text-primary">
              {count}개 담음
            </span>
          ) : null}
          {unmeasuredCount > 0 ? (
            <span className="rounded-full bg-surface px-2 py-0.5 text-micro font-medium text-muted-foreground tabular-nums">
              미측정 {unmeasuredCount}개
            </span>
          ) : null}
        </span>
        <span
          id={id}
          className="text-caption text-muted-foreground tabular-nums break-keep wrap-break-word"
        >
          {showSpace ? `${getSpaceLabel(item.spaceId)} · ` : ''}
          {hint}
          {item.requiresSpecialist ? ' · 전문 운송 확인' : ''}
        </span>
      </span>
      <span
        aria-hidden="true"
        className={cn(
          'inline-flex shrink-0 items-center gap-0.5 rounded-full border px-2 py-1 text-caption font-medium whitespace-nowrap',
          isDirectAdd
            ? 'border-primary/30 bg-cream-soft text-primary-deep dark:bg-primary/15 dark:text-primary'
            : 'border-hairline bg-surface text-foreground'
        )}
      >
        {isDirectAdd ? <Plus aria-hidden="true" className="size-3.5" /> : null}
        {action}
        {!isDirectAdd ? (
          <ChevronRight aria-hidden="true" className="size-3.5" />
        ) : null}
      </span>
    </button>
  );
}

function RowList({
  rows,
  variantLabels,
  issues,
  onEditRow,
  onRemoveRow,
  onQuantity,
  onToggleDisposal,
  onToggleSeparate,
}: {
  rows: InventoryRow[];
  variantLabels: ReadonlyMap<string, string>;
  issues: InventoryIssue[];
} & Pick<
  InventoryPanelProps,
  | 'onEditRow'
  | 'onRemoveRow'
  | 'onQuantity'
  | 'onToggleDisposal'
  | 'onToggleSeparate'
>) {
  return (
    <ul className="divide-y divide-hairline-soft overflow-hidden rounded-xl border border-hairline bg-canvas">
      {rows.map(row => {
        const label = getRowLabel(row);
        const invalid = issues.find(issue => issue.rowId === row.id);
        return (
          <li
            key={row.id}
            className={cn(
              'flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2 pe-1.5 ps-3',
              invalid && 'bg-destructive/5 ring-1 ring-inset ring-destructive'
            )}
          >
            <div className="min-w-0 flex-1 basis-40 py-1">
              <p className="text-body-sm font-medium wrap-anywhere">
                {row.name}
              </p>
              <p className="text-caption text-muted-foreground tabular-nums break-keep wrap-break-word">
                {describeRow(row, variantLabels)}
              </p>
              {row.disposalPlanned ? (
                <p className="text-caption font-medium text-primary-deep dark:text-primary">
                  폐기 예정 · 짐 줄여 보기에서 빼 볼 수 있어요
                </p>
              ) : null}
              {row.separateTransport ? (
                <p className="text-caption font-medium">
                  별도 운송 · 계산에서 빠짐
                </p>
              ) : null}
              {invalid ? (
                <p className="text-sm text-destructive">
                  {invalid.reason === 'quantity-limit'
                    ? '분해한 부품까지 500개를 넘었어요. 수량을 줄여 주세요.'
                    : '확인이 필요해요. 수정에서 값을 고쳐 주세요.'}
                </p>
              ) : null}
            </div>
            <div className="ms-auto flex items-start gap-1">
              <QuantityInput
                label={`${label} 수량`}
                value={row.quantity}
                min={MIN_ROW_QUANTITY}
                max={MAX_ROW_QUANTITY}
                onCommit={quantity => onQuantity(row.id, quantity)}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                data-edit-row={row.id}
                aria-label={`${label} 수정`}
                onClick={() => onEditRow(row.id)}
              >
                <Pencil aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                aria-label={`${label} 삭제`}
                onClick={() => onRemoveRow(row.id)}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </div>
            <div className="flex w-full flex-wrap items-center gap-1.5 pt-1">
              <button
                type="button"
                aria-label={`${label} 폐기 예정`}
                aria-pressed={Boolean(row.disposalPlanned)}
                onClick={() => onToggleDisposal(row.id)}
                className={cn(
                  'min-h-11 cursor-pointer rounded-full border px-3 text-caption font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  row.disposalPlanned
                    ? 'border-primary bg-cream font-semibold text-primary-deep dark:bg-primary/15 dark:text-primary'
                    : 'border-hairline bg-surface/60 text-muted-foreground hover:text-foreground'
                )}
              >
                폐기 예정
              </button>
              <button
                type="button"
                aria-label={`${label} 별도 운송`}
                aria-pressed={row.separateTransport}
                onClick={() => onToggleSeparate(row.id)}
                className={cn(
                  'min-h-11 cursor-pointer rounded-full border px-3 text-caption font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  row.separateTransport
                    ? 'border-primary bg-cream font-semibold text-primary-deep dark:bg-primary/15 dark:text-primary'
                    : 'border-hairline bg-surface/60 text-muted-foreground hover:text-foreground'
                )}
              >
                별도 운송
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function describeRow(
  row: InventoryRow,
  variantLabels: ReadonlyMap<string, string>
): string {
  return [
    row.kind === 'item' ? getSpaceLabel(row.spaceId) : '',
    row.size.widthMm > 0 ? formatSize(row.size) : '크기 미입력',
    row.weightGrams === null ? '' : formatKg(row.weightGrams),
    row.variantId === null
      ? ''
      : (variantLabels.get(row.variantId) ?? '예시 규격'),
    row.parts
      ? `${row.parts.reduce((sum, { quantity }) => sum + quantity, 0)}개로 나눔`
      : '',
  ]
    .filter(Boolean)
    .join(' · ');
}
