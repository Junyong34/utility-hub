import { useId, type RefObject } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { SegmentedControl } from '@/shared/ui/segmented-control';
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
  onAddItem: (item: ItemDefinition) => void;
  onAddCustom: () => void;
  onAddBox: (preset: ItemVariant | null) => void;
  onEditRow: (rowId: string) => void;
  onRemoveRow: (rowId: string) => void;
  onQuantity: (rowId: string, quantity: number) => void;
}

const BOX_OPTIONS = [
  { value: 'entered', label: '박스 입력' },
  { value: 'none', label: '잔짐 없음' },
  { value: 'unknown', label: '아직 모름' },
] as const;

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
  onAddItem,
  onAddCustom,
  onAddBox,
  ...rowActions
}: InventoryPanelProps) {
  const id = useId();
  const query = browse.query.trim().replaceAll(' ', '').toLowerCase();
  const items = data.items.filter(item =>
    query === ''
      ? item.spaceId === browse.spaceId
      : item.name.replaceAll(' ', '').toLowerCase().includes(query)
  );
  const itemRows = draft.rows.filter(row => row.kind === 'item');
  const boxRows = draft.rows.filter(row => row.kind === 'box');
  const itemCounts = new Map<string, number>();
  for (const row of itemRows)
    if (row.itemId)
      itemCounts.set(
        row.itemId,
        (itemCounts.get(row.itemId) ?? 0) + row.quantity
      );

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <section aria-label="짐 고르기" className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}search`}>전체 검색</Label>
          <Input
            id={`${id}search`}
            type="search"
            autoComplete="off"
            placeholder="예: 소파, 냉장고"
            value={browse.query}
            onChange={event =>
              onBrowse({ ...browse, query: event.target.value })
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
                onClick={() => onBrowse({ spaceId: space.id, query: '' })}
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
        {items.length > 0 ? (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
            {items.map(item => (
              <li key={item.id}>
                <ItemCard
                  item={item}
                  count={itemCounts.get(item.id) ?? 0}
                  showSpace={query !== ''}
                  onAdd={() => onAddItem(item)}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-lg bg-surface p-4 text-sm">
            {query === ''
              ? '이 공간에 준비한 품목이 없어요. 직접 입력해 주세요.'
              : '찾는 짐이 없어요. 직접 입력으로 이름과 크기를 넣어 주세요.'}
          </p>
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
        className="flex min-w-0 flex-col gap-3"
      >
        <h3 id={`${id}list`} tabIndex={-1} className="text-lg font-semibold">
          담은 짐
        </h3>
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
          <RowList rows={itemRows} issues={issues} {...rowActions} />
        ) : (
          <p className="rounded-lg bg-surface p-4 text-sm">
            아직 담은 가구가 없어요. 큰 가구부터 골라 보세요.
          </p>
        )}
      </section>

      <section
        aria-labelledby={`${id}boxes`}
        className="flex min-w-0 flex-col gap-3"
      >
        <h3
          id={`${id}boxes`}
          data-focus="boxes"
          tabIndex={-1}
          className="scroll-mt-24 text-lg font-semibold outline-none"
        >
          잔짐 박스
        </h3>
        <SegmentedControl
          label="잔짐 박스 상태"
          value={boxChoice}
          options={BOX_OPTIONS}
          onChange={onBoxChoice}
        />
        {boxChoice === 'entered' ? (
          <>
            {boxRows.length > 0 ? (
              <RowList rows={boxRows} issues={issues} {...rowActions} />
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
  showSpace,
  onAdd,
}: {
  item: ItemDefinition;
  count: number;
  showSpace: boolean;
  onAdd: () => void;
}) {
  const id = useId();
  const [variant] = item.variants;
  return (
    <button
      type="button"
      aria-label={`${item.name} 담기`}
      aria-describedby={id}
      onClick={onAdd}
      className="flex h-full min-h-20 w-full cursor-pointer flex-col justify-between gap-1 rounded-lg border border-hairline bg-canvas p-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-cream-soft disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span className="flex items-start justify-between gap-2">
        <span className="min-w-0 font-medium break-keep wrap-anywhere">
          {item.name}
        </span>
        <Plus
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-primary-deep dark:text-primary"
        />
      </span>
      <span
        id={id}
        className="flex flex-col text-xs leading-relaxed text-muted-foreground tabular-nums"
      >
        <span>
          {showSpace ? `${getSpaceLabel(item.spaceId)} · ` : ''}
          {variant ? `예시 ${formatSize(variant.size)}` : '크기 직접 입력'}
        </span>
        {item.requiresSpecialist ? <span>전문 운송 확인</span> : null}
        {count > 0 ? (
          <span className="font-semibold text-foreground">{count}개 담음</span>
        ) : null}
      </span>
    </button>
  );
}

function RowList({
  rows,
  issues,
  onEditRow,
  onRemoveRow,
  onQuantity,
}: {
  rows: InventoryRow[];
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
              'flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border bg-canvas py-2 pr-1 pl-4',
              invalid ? 'border-destructive' : 'border-hairline'
            )}
          >
            <div className="min-w-0 flex-1 basis-40 py-1">
              <p className="font-medium wrap-anywhere">{row.name}</p>
              <p className="text-sm text-muted-foreground tabular-nums">
                {describeRow(row)}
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

function describeRow(row: InventoryRow): string {
  return [
    row.kind === 'item' ? getSpaceLabel(row.spaceId) : '',
    row.size.widthMm > 0 ? formatSize(row.size) : '크기 미입력',
    row.weightGrams === null ? '' : formatKg(row.weightGrams),
    row.variantId === null ? '' : '예시 규격',
    row.parts ? `부품 ${row.parts.length}종으로 분해` : '',
  ]
    .filter(Boolean)
    .join(' · ');
}
