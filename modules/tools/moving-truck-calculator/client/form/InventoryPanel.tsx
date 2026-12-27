import { useId, useState, type ReactNode, type RefObject } from 'react';
import { ChevronDown, Package, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import {
  MAX_ROW_QUANTITY,
  MAX_TOTAL_UNITS,
  MIN_ROW_QUANTITY,
} from '../../domain/limits.ts';
import type {
  InventoryDraft,
  InventoryIssue,
  InventoryRow,
} from '../../domain/types.ts';
import { formatKg, formatSize } from '../../ui/calculator/format.ts';
import {
  editRowTarget,
  focusTarget,
  unmeasuredRowTarget,
} from '../../ui/calculator/screen-targets.ts';
import { getRowLabel, getSpaceLabel } from '../../ui/calculator/spaces.ts';
import { AssetImage } from './AssetImage.tsx';
import { AssetPicker, type AssetPickerProps } from './AssetPicker.tsx';
import { hasPossibleWasherDuplicate } from './draft-editing.ts';
import {
  groupRowsBySpace,
  type OpenSpaces,
  type RowGroup,
} from './inventory-groups.ts';
import { QuantityInput } from './QuantityInput.tsx';

export type BoxChoice = Exclude<InventoryDraft['boxState'], 'entered'>;

export interface ListNotice {
  text: string;
  tone: 'info' | 'error';
  onUndo?: () => void;
}

interface InventoryPanelProps extends AssetPickerProps {
  issues: InventoryIssue[];
  onBoxChoice: (choice: BoxChoice) => void;
  /** 담은 짐에서 직접 펼치거나 접은 공간. */
  openSpaces: OpenSpaces;
  onOpenSpaces: (openSpaces: OpenSpaces) => void;
  notice: ListNotice | null;
  undoRef: RefObject<HTMLButtonElement | null>;
  onSearch: () => void;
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
  { value: 'unknown', label: '아직 모름' },
  { value: 'none', label: '잔짐 없음' },
] as const;

export function InventoryPanel({
  data,
  draft,
  issues,
  pickerRef,
  picked,
  onPick,
  onBoxChoice,
  openSpaces,
  onOpenSpaces,
  notice,
  undoRef,
  onAdd,
  onEditDetails,
  onAddCustom,
  onAddFromQuery,
  onAddOwnBox,
  onEnterBoxes,
  onViewItems,
  onSearch,
  onMeasureUnmeasured,
  onRemoveUnmeasured,
  onUnmeasuredQuantity,
  ...rowActions
}: InventoryPanelProps) {
  const id = useId();
  /** 수정·삭제 버튼을 펼친 짐. 한 번에 하나만 펼친다. */
  const [openRowId, setOpenRowId] = useState<string | null>(null);

  const itemRows = draft.rows.filter(row => row.kind === 'item');
  const boxRows = draft.rows.filter(row => row.kind === 'box');

  const variantLabels = new Map(
    [...data.items.flatMap(item => item.variants), ...data.boxPresets].map(
      variant => [variant.id, variant.label]
    )
  );

  const countRows = (rows: InventoryRow[]) =>
    rows.reduce((sum, row) => sum + row.quantity, 0);
  const itemCount = countRows(itemRows);
  const boxCount = countRows(boxRows);
  const rowGroups = groupRowsBySpace(
    itemRows,
    openSpaces,
    new Set(issues.map(({ rowId }) => rowId))
  );
  const allOpen = rowGroups.every(({ open }) => open);
  const rowListProps = {
    variantLabels,
    issues,
    openRowId,
    onOpenRow: setOpenRowId,
    ...rowActions,
  };
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <AssetPicker
        data={data}
        draft={draft}
        pickerRef={pickerRef}
        picked={picked}
        onPick={onPick}
        onAdd={onAdd}
        onEditDetails={onEditDetails}
        onAddCustom={onAddCustom}
        onAddFromQuery={onAddFromQuery}
        onAddOwnBox={onAddOwnBox}
        onEnterBoxes={onEnterBoxes}
        onViewItems={onViewItems}
      />

      <section
        aria-labelledby={`${id}list`}
        className="flex min-w-0 flex-col gap-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3
              id={`${id}list`}
              {...focusTarget('items')}
              tabIndex={-1}
              className="text-base font-semibold outline-none"
            >
              담은 짐
            </h3>
            {itemCount + boxCount > 0 ? (
              <span className="rounded-full bg-cream px-2 py-0.5 text-xs font-semibold text-primary-deep tabular-nums dark:bg-primary/20 dark:text-primary">
                {itemCount + boxCount}개
              </span>
            ) : null}
          </div>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={onSearch}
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
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
            <ListHeading count={itemCount}>
              <h4 className="text-sm font-semibold">가구·가전</h4>
            </ListHeading>
            {rowGroups.length > 1 ? (
              <Button
                type="button"
                variant="ghost"
                className="h-11 px-2 text-caption"
                onClick={() =>
                  onOpenSpaces(
                    Object.fromEntries(
                      rowGroups.map(({ spaceId }) => [spaceId, !allOpen])
                    )
                  )
                }
              >
                {allOpen ? '모두 접기' : '모두 펼치기'}
              </Button>
            ) : null}
          </div>
          {rowGroups.length > 0 ? (
            <div className="divide-y divide-hairline overflow-hidden rounded-xl border border-hairline bg-canvas">
              {rowGroups.map(group => (
                <SpaceGroup
                  key={group.spaceId}
                  group={group}
                  onToggle={() =>
                    onOpenSpaces({
                      ...openSpaces,
                      [group.spaceId]: !group.open,
                    })
                  }
                >
                  <RowList rows={group.rows} {...rowListProps} />
                </SpaceGroup>
              ))}
            </div>
          ) : (
            <p className="rounded-xl bg-surface p-4 text-sm">
              아직 담은 가구가 없어요. 큰 가구부터 골라 보세요.
            </p>
          )}
        </div>
        <section
          aria-labelledby={`${id}boxes`}
          className="mt-2 flex min-w-0 flex-col overflow-hidden rounded-xl border border-beige-deep bg-cream-soft"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 p-3">
            <ListHeading count={boxCount}>
              <Package aria-hidden="true" className="size-4" />
              <h4
                id={`${id}boxes`}
                {...focusTarget('boxes')}
                tabIndex={-1}
                className="scroll-mt-24 text-sm font-semibold outline-none"
              >
                잔짐 박스
              </h4>
            </ListHeading>
            <Button
              type="button"
              variant="onCream"
              className="min-h-11"
              onClick={onEnterBoxes}
            >
              <Plus aria-hidden="true" />
              {boxRows.length > 0 ? '박스 더 담기' : '박스 담기'}
            </Button>
          </div>
          {boxRows.length > 0 ? (
            <div className="border-t border-hairline bg-canvas">
              <RowList rows={boxRows} {...rowListProps} />
            </div>
          ) : (
            <div className="flex flex-col gap-2 px-3 pb-3">
              <SegmentedControl
                label="잔짐 박스 상태"
                value={draft.boxState === 'none' ? 'none' : 'unknown'}
                options={BOX_OPTIONS}
                onChange={onBoxChoice}
              />
              <p className="text-sm leading-relaxed text-muted-foreground break-keep">
                {draft.boxState === 'none'
                  ? '박스 없이 담은 짐만 계산해요.'
                  : '큰 짐만 먼저 계산해요. 박스 수를 알게 되면 담아 주세요.'}
              </p>
            </div>
          )}
        </section>
      </section>

      {draft.unmeasured.length > 0 ? (
        <section
          aria-labelledby={`${id}unmeasured`}
          className="flex min-w-0 scroll-mt-24 flex-col gap-2.5 outline-none"
        >
          <div className="flex flex-col gap-1">
            <h3
              id={`${id}unmeasured`}
              {...focusTarget('unmeasured')}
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
                      {...unmeasuredRowTarget(item.id)}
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
    </div>
  );
}

/** 담은 짐의 묶음 제목과 수량. */
function ListHeading({
  count,
  children,
}: {
  count: number;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-1.5">
      {children}
      {count > 0 ? (
        <span className="text-caption font-medium text-muted-foreground tabular-nums">
          {count}개
        </span>
      ) : null}
    </div>
  );
}

/** 공간 하나의 짐 묶음. 접으면 어떤 짐이 있는지 이름만 보여준다. */
function SpaceGroup({
  group,
  onToggle,
  children,
}: {
  group: RowGroup;
  onToggle: () => void;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <h5>
        <button
          type="button"
          aria-expanded={group.open}
          aria-controls={id}
          aria-label={`${group.label} 짐 ${group.quantity}개`}
          onClick={onToggle}
          className="flex min-h-11 w-full cursor-pointer items-center gap-2 bg-surface px-3 text-start transition-colors outline-none hover:bg-cream-soft/60 focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50"
        >
          <span className="shrink-0 text-caption font-semibold">
            {group.label}
          </span>
          <span className="shrink-0 text-caption text-muted-foreground tabular-nums">
            {group.quantity}개
          </span>
          <span className="min-w-0 flex-1 truncate text-caption font-normal text-muted-foreground">
            {group.open ? '' : group.rows.map(({ name }) => name).join(', ')}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              'size-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none',
              group.open && 'rotate-180'
            )}
          />
        </button>
      </h5>
      <div
        id={id}
        hidden={!group.open}
        className="border-t border-hairline-soft"
      >
        {group.open ? children : null}
      </div>
    </div>
  );
}

/** 이름과 수량만 한 줄로 보여주고, 나머지 조작은 이름을 눌러 펼친다. */
function RowList({
  rows,
  variantLabels,
  issues,
  openRowId,
  onOpenRow,
  onEditRow,
  onRemoveRow,
  onQuantity,
  onToggleDisposal,
  onToggleSeparate,
}: {
  rows: InventoryRow[];
  variantLabels: ReadonlyMap<string, string>;
  issues: InventoryIssue[];
  openRowId: string | null;
  onOpenRow: (rowId: string | null) => void;
} & Pick<
  InventoryPanelProps,
  | 'onEditRow'
  | 'onRemoveRow'
  | 'onQuantity'
  | 'onToggleDisposal'
  | 'onToggleSeparate'
>) {
  const id = useId();
  return (
    <ul className="divide-y divide-hairline-soft">
      {rows.map(row => {
        const label = getRowLabel(row);
        const invalid = issues.find(issue => issue.rowId === row.id);
        // 고칠 값이 있으면 수정 버튼을 바로 보여준다.
        const open = Boolean(invalid) || openRowId === row.id;
        return (
          <li
            key={row.id}
            className={cn(
              invalid && 'bg-destructive/5 ring-1 ring-inset ring-destructive'
            )}
          >
            <div className="flex items-center gap-1 pe-1">
              <button
                type="button"
                {...editRowTarget(row.id)}
                aria-label={`${label} 자세히`}
                aria-expanded={open}
                aria-controls={`${id}${row.id}`}
                onClick={() => onOpenRow(open ? null : row.id)}
                className={cn(
                  'flex min-h-13 min-w-0 flex-1 cursor-pointer items-center py-1.5 text-start outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50',
                  row.kind === 'box' ? 'gap-1 ps-2' : 'gap-2 ps-3'
                )}
              >
                {row.kind === 'box' ? (
                  <AssetImage
                    itemId={null}
                    variantId={row.variantId}
                    className="h-7 w-8 shrink-0 object-contain"
                  />
                ) : null}
                <span className="flex min-w-0 flex-1 flex-col">
                  <span
                    className={cn(
                      'text-body-sm font-medium',
                      open ? 'wrap-anywhere' : 'truncate'
                    )}
                  >
                    {row.name}
                  </span>
                  <span
                    className={cn(
                      'text-caption text-muted-foreground tabular-nums',
                      open ? 'break-keep wrap-break-word' : 'truncate'
                    )}
                  >
                    {open
                      ? describeRow(row, variantLabels)
                      : formatRowSize(row)}
                  </span>
                  {row.disposalPlanned || row.separateTransport ? (
                    <span className="text-caption font-medium text-primary-deep dark:text-primary">
                      {row.disposalPlanned ? '폐기 예정' : '별도 운송'}
                    </span>
                  ) : null}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    'size-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none',
                    open && 'rotate-180'
                  )}
                />
              </button>
              <QuantityInput
                label={`${label} 수량`}
                value={row.quantity}
                min={MIN_ROW_QUANTITY}
                max={MAX_ROW_QUANTITY}
                compact
                onCommit={quantity => onQuantity(row.id, quantity)}
              />
            </div>
            <div
              id={`${id}${row.id}`}
              hidden={!open}
              className="flex flex-col gap-2 px-3 pb-3"
            >
              {invalid ? (
                <p className="text-sm text-destructive">
                  {invalid.reason === 'quantity-limit'
                    ? `분해한 부품까지 ${MAX_TOTAL_UNITS}개를 넘었어요. 수량을 줄여 주세요.`
                    : '확인이 필요해요. 수정에서 값을 고쳐 주세요.'}
                </p>
              ) : null}
              {row.disposalPlanned || row.separateTransport ? (
                <p className="text-caption text-muted-foreground break-keep">
                  {row.disposalPlanned
                    ? '짐 줄여 보기에서 빼 볼 수 있어요.'
                    : '차량 계산에서 빠져 있어요.'}
                </p>
              ) : null}
              <div className="flex flex-wrap items-center gap-1.5">
                <ToggleChip
                  label={label}
                  text="폐기 예정"
                  pressed={Boolean(row.disposalPlanned)}
                  onClick={() => onToggleDisposal(row.id)}
                />
                <ToggleChip
                  label={label}
                  text="별도 운송"
                  pressed={row.separateTransport}
                  onClick={() => onToggleSeparate(row.id)}
                />
                <span className="ms-auto flex">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-lg"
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
                </span>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function ToggleChip({
  label,
  text,
  pressed,
  onClick,
}: {
  label: string;
  text: string;
  pressed: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={`${label} ${text}`}
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        'min-h-11 cursor-pointer rounded-full border px-3 text-caption font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
        pressed
          ? 'border-primary bg-cream font-semibold text-primary-deep dark:bg-primary/15 dark:text-primary'
          : 'border-hairline bg-surface/60 text-muted-foreground hover:text-foreground'
      )}
    >
      {text}
    </button>
  );
}

/** 좁은 행에서도 세 변이 잘리지 않게 붙여 쓴다. */
function formatRowSize({ size }: InventoryRow): string {
  return size.widthMm > 0
    ? formatSize(size).replaceAll(' × ', '×')
    : '크기 미입력';
}

function describeRow(
  row: InventoryRow,
  variantLabels: ReadonlyMap<string, string>
): string {
  return [
    formatRowSize(row),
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
