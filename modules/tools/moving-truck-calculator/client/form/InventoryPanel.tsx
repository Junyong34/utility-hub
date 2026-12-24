import { useId, useRef, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react';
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
  onAddVariant: (item: ItemDefinition, variant: ItemVariant) => void;
  onAddOwnSize: (item: ItemDefinition) => void;
  onAddCustom: () => void;
  onAddFromQuery: (query: string) => void;
  onAddBox: (preset: ItemVariant | null) => void;
  onEnterBoxes: () => void;
  onEditRow: (rowId: string) => void;
  onRemoveRow: (rowId: string) => void;
  onQuantity: (rowId: string, quantity: number) => void;
  onMeasureUnmeasured: (id: string) => void;
  onRemoveUnmeasured: (id: string) => void;
  onUnmeasuredQuantity: (id: string, quantity: number) => void;
}

const BOX_OPTIONS = [
  { value: 'entered', label: '박스 입력' },
  { value: 'none', label: '잔짐 없음' },
  { value: 'unknown', label: '아직 모름' },
] as const;

const PACKING_HINTS: Record<PackingHint, string> = {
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
  onAddVariant,
  onAddOwnSize,
  onAddCustom,
  onAddFromQuery,
  onAddBox,
  onEnterBoxes,
  onMeasureUnmeasured,
  onRemoveUnmeasured,
  onUnmeasuredQuantity,
  ...rowActions
}: InventoryPanelProps) {
  const id = useId();
  const cardsRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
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
  for (const row of itemRows)
    if (row.itemId)
      itemCounts.set(
        row.itemId,
        (itemCounts.get(row.itemId) ?? 0) + row.quantity
      );
  const unmeasuredCounts = new Map<string, number>();
  for (const item of draft.unmeasured)
    if (item.itemId)
      unmeasuredCounts.set(
        item.itemId,
        (unmeasuredCounts.get(item.itemId) ?? 0) + item.quantity
      );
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
        ? `바로 담을 수 있는 규격 ${found.variants.length}개를 찾았어요.`
        : alternatives.length > 0 && items.length + found.variants.length === 0
          ? `일치하는 품목은 없지만 비슷한 품목 ${alternatives.length}개를 찾았어요.`
          : `품목 ${items.length}개, 규격 ${found.variants.length}개를 찾았어요.`;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section aria-label="짐 고르기" className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}search`}>전체 검색</Label>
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
        <div
          role="group"
          aria-label="공간"
          className="grid grid-cols-4 gap-2 sm:grid-cols-8 lg:grid-cols-4"
        >
          {SPACES.map(space => {
            const active = query === '' && space.id === browse.spaceId;
            return (
              <button
                key={space.id}
                type="button"
                data-space={space.id}
                aria-pressed={active}
                onClick={() =>
                  onBrowse({ spaceId: space.id, query: '', itemId: null })
                }
                className={cn(
                  'min-h-11 cursor-pointer rounded-full border px-1 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50',
                  active
                    ? 'border-primary bg-cream font-semibold'
                    : 'border-hairline bg-canvas'
                )}
              >
                {space.label}
              </button>
            );
          })}
        </div>
        {pickedItem ? (
          <ItemVariantPicker
            key={pickedItem.id}
            item={pickedItem}
            counts={variantCounts}
            onAdd={variant => onAddVariant(pickedItem, variant)}
            onAddOwnSize={() => onAddOwnSize(pickedItem)}
            onBack={closePicker}
          />
        ) : (
          <div ref={cardsRef} className="flex min-w-0 flex-col gap-2.5">
            <p aria-live="polite" className="sr-only">
              {searchAnnouncement}
            </p>
            {packingHint ? (
              <div className="flex flex-col items-start gap-2 rounded-lg bg-surface p-4 text-sm leading-relaxed break-keep">
                <p>{PACKING_HINTS[packingHint]}</p>
                {packingHint === 'boxed' ? (
                  <Button
                    type="button"
                    variant="onCream"
                    className="h-11"
                    onClick={onEnterBoxes}
                  >
                    잔짐 박스 입력으로 이동
                  </Button>
                ) : null}
              </div>
            ) : null}
            {items.length > 0 ? (
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
                {items.map(item => (
                  <li key={item.id}>
                    <ItemCard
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
              <div className="flex min-w-0 flex-col gap-2">
                <h3 className="text-sm font-semibold">비슷한 품목</h3>
                <p className="text-xs text-muted-foreground break-keep">
                  정확히 맞는 품목은 없지만 대안으로 직접 담아 볼 수 있어요.
                </p>
                <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
                  {alternatives.map(item => (
                    <li key={item.id}>
                      <ItemCard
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
              <VariantResults
                key={query}
                matches={found.variants}
                counts={variantCounts}
                onAdd={({ item, variant }) =>
                  item ? onAddVariant(item, variant) : onAddBox(variant)
                }
              />
            ) : null}
            {items.length + found.variants.length + alternatives.length === 0 &&
            !packingHint ? (
              <div className="flex flex-col items-start gap-3 rounded-lg bg-surface p-4 text-sm leading-relaxed break-keep">
                <p>
                  {query === ''
                    ? '이 공간에 준비한 품목이 없어요. 직접 입력해 주세요.'
                    : '찾는 짐이 없어요. 품목 이름만 검색하거나, 검색어를 이름으로 바로 추가할 수 있어요.'}
                </p>
                {query !== '' ? (
                  <Button
                    type="button"
                    variant="cream"
                    className="h-auto min-h-11 max-w-full py-2 text-left whitespace-normal wrap-anywhere"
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
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="self-start"
          onClick={onAddCustom}
        >
          <Plus aria-hidden="true" />
          직접 입력
        </Button>
      </section>

      <section
        aria-labelledby={`${id}list`}
        className="flex min-w-0 flex-col gap-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3
            id={`${id}list`}
            tabIndex={-1}
            className="text-base font-semibold"
          >
            담은 짐
          </h3>
          <Button
            type="button"
            variant="outline"
            className="h-11"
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
                  className="h-11"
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
          <p className="rounded-lg bg-surface p-4 text-sm">
            아직 담은 가구가 없어요. 큰 가구부터 골라 보세요.
          </p>
        )}
      </section>

      {draft.unmeasured.length > 0 ? (
        <section
          aria-labelledby={`${id}unmeasured`}
          data-focus="unmeasured"
          tabIndex={-1}
          className="flex min-w-0 scroll-mt-24 flex-col gap-2 outline-none"
        >
          <div className="flex flex-col gap-1">
            <h3 id={`${id}unmeasured`} className="text-base font-semibold">
              나중에 측정할 짐
            </h3>
            <p className="text-xs leading-relaxed text-muted-foreground break-keep">
              부피와 무게, 차량 추천에서 빠져 있어요. 크기를 재서 넣으면 계산에
              반영돼요.
            </p>
          </div>
          <ul className="flex flex-col gap-2">
            {draft.unmeasured.map(item => {
              const label = `${getSpaceLabel(item.spaceId)} ${item.name}`;
              return (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-lg border border-hairline bg-canvas py-2 pr-1 pl-3"
                >
                  <div className="min-w-0 flex-1 basis-36 py-1">
                    <p className="text-body-sm font-medium wrap-anywhere">
                      {item.name}
                    </p>
                    <p className="text-caption text-muted-foreground break-keep wrap-break-word">
                      {getSpaceLabel(item.spaceId)} · 크기 미측정
                    </p>
                  </div>
                  <div className="ml-auto flex flex-wrap items-center gap-1">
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
                      className="h-11"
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
        className="flex min-w-0 flex-col gap-2"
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
            className="h-11"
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
          <>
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
            <div className="flex flex-wrap gap-2">
              {data.boxPresets.map(preset => (
                <Button
                  key={preset.id}
                  type="button"
                  variant="cream"
                  className="h-auto min-h-11 max-w-full py-2 whitespace-normal"
                  onClick={() => onAddBox(preset)}
                >
                  <Plus aria-hidden="true" />
                  {preset.label} 담기
                </Button>
              ))}
              <Button
                type="button"
                variant="outline"
                className="h-11"
                onClick={() => onAddBox(null)}
              >
                <Plus aria-hidden="true" />
                다른 크기 박스
              </Button>
            </div>
          </>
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

function ItemCard({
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
  const Icon = hasChoice ? ChevronRight : Plus;
  return (
    <button
      type="button"
      data-item={item.id}
      aria-label={`${item.name} ${hasChoice ? '규격 고르기' : '담기'}`}
      aria-describedby={id}
      onClick={onAdd}
      className="flex h-full min-h-20 w-full cursor-pointer flex-col justify-between gap-1 rounded-lg border border-hairline bg-canvas p-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-cream-soft disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span className="flex items-start justify-between gap-2">
        <span className="min-w-0 text-body-sm font-medium break-keep wrap-anywhere">
          {item.name}
        </span>
        <Icon
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-primary-deep dark:text-primary"
        />
      </span>
      <span
        id={id}
        className="flex flex-col text-caption text-muted-foreground tabular-nums break-keep wrap-break-word"
      >
        <span>
          {showSpace ? `${getSpaceLabel(item.spaceId)} · ` : ''}
          {hasChoice
            ? `규격 ${item.variants.length}개`
            : variant
              ? `예시 ${formatSize(variant.size)}`
              : '크기 직접 입력'}
        </span>
        {item.requiresSpecialist ? <span>전문 운송 확인</span> : null}
        {count > 0 ? (
          <span className="font-semibold text-foreground">{count}개 담음</span>
        ) : null}
        {unmeasuredCount > 0 ? (
          <span className="font-medium text-muted-foreground">
            미측정 {unmeasuredCount}개
          </span>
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
}: {
  rows: InventoryRow[];
  variantLabels: ReadonlyMap<string, string>;
  issues: InventoryIssue[];
} & Pick<InventoryPanelProps, 'onEditRow' | 'onRemoveRow' | 'onQuantity'>) {
  return (
    <ul className="flex flex-col gap-2">
      {rows.map(row => {
        const label = getRowLabel(row);
        const invalid = issues.some(
          issue => issue.rowId === row.id && issue.reason !== 'quantity-limit'
        );
        return (
          <li
            key={row.id}
            className={cn(
              'flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border bg-canvas py-2 pr-1 pl-3',
              invalid ? 'border-destructive' : 'border-hairline'
            )}
          >
            <div className="min-w-0 flex-1 basis-40 py-1">
              <p className="text-body-sm font-medium wrap-anywhere">
                {row.name}
              </p>
              <p className="text-caption text-muted-foreground tabular-nums break-keep wrap-break-word">
                {describeRow(row, variantLabels)}
              </p>
              {row.separateTransport ? (
                <p className="text-sm font-medium">별도 운송 · 계산에서 빠짐</p>
              ) : null}
              {invalid ? (
                <p className="text-sm text-destructive">
                  확인이 필요해요. 수정에서 값을 고쳐 주세요.
                </p>
              ) : null}
            </div>
            <div className="ml-auto flex items-start">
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
