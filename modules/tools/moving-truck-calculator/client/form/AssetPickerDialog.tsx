import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { flushSync } from 'react-dom';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/shared/ui/dialog';
import { Input } from '@/shared/ui/input';
import { useDismissOnBack } from '@/shared/ui/use-dismiss-on-back';
import { isMoverBox } from '../../domain/box-groups.ts';
import { findPackingHint } from '../../domain/catalog-search.ts';
import { ITEM_KINDS } from '../../domain/item-kinds.ts';
import { MAX_ROW_QUANTITY, MIN_ROW_QUANTITY } from '../../domain/limits.ts';
import { getSizePresets } from '../../domain/size-presets.ts';
import type {
  InventoryDraft,
  InventoryRow,
  MovingDataSet,
} from '../../domain/types.ts';
import { formatSize } from '../../ui/calculator/format.ts';
import {
  SPACES,
  getRowLabel,
  getSpaceLabel,
} from '../../ui/calculator/spaces.ts';
import {
  ALL,
  INITIAL_FILTER,
  countKinds,
  findAssets,
  getAssetImage,
  getBoxImage,
  setKind,
  setQuery,
  setSpace,
  type Asset,
  type AssetFilter,
} from './asset-catalog.ts';
import { AssetConfig } from './AssetConfig.tsx';
import { AssetImage } from './AssetImage.tsx';
import { createCustomRow } from './draft-editing.ts';
import { PACKING_HINTS, type ListNotice } from './InventoryPanel.tsx';
import { QuantityInput } from './QuantityInput.tsx';

const SPACE_OPTIONS = [{ id: ALL, label: '전체' }, ...SPACES] as const;
const KIND_OPTIONS = [
  { id: ALL, label: '전체' },
  ...ITEM_KINDS,
  { id: 'box', label: '박스' },
] as const;

/** 이보다 넓으면 목록과 크기 입력을 나란히 보여준다. */
const WIDE_QUERY = '(min-width: 1024px)';

function describeAsset(asset: Asset): string {
  if (asset.kind === 'box')
    return `${formatSize(asset.variant.size)}${isMoverBox(asset.variant.id) ? ' · 이사업체에서 많이 써요' : ''}`;
  const { variants, id } = asset.item;
  if (asset.brand) {
    const count = variants.filter(({ brand }) => brand === asset.brand).length;
    return `${asset.brand} 예시 ${count}개`;
  }
  if (variants.length > 0) return `예시 규격 ${variants.length}개`;
  return getSizePresets(id).length > 0 ? '참고 크기' : '크기 직접 입력';
}

function FilterChips<T extends string>({
  label,
  options,
  value,
  getCount,
  onChange,
}: {
  label: string;
  options: readonly { id: T; label: string }[];
  value: T;
  getCount?: (id: T) => number;
  onChange: (id: T) => void;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <span
        aria-hidden="true"
        className="shrink-0 text-caption font-semibold text-muted-foreground"
      >
        {label}
      </span>
      <div
        role="group"
        aria-label={label}
        className="-my-1 flex min-w-0 gap-1 overflow-x-auto py-1 pe-4 [scrollbar-width:none] lg:flex-wrap"
      >
        {options.map(option => {
          const active = option.id === value;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={active}
              disabled={!active && getCount?.(option.id) === 0}
              onClick={() => onChange(option.id)}
              className={cn(
                'min-h-11 shrink-0 cursor-pointer rounded-full border px-3 text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset disabled:cursor-default disabled:opacity-40',
                active
                  ? 'border-primary bg-cream font-semibold text-primary-deep dark:bg-primary/15 dark:text-primary'
                  : 'border-hairline bg-canvas font-medium hover:border-hairline-strong'
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export interface AssetPickerDialogProps {
  data: MovingDataSet;
  draft: InventoryDraft;
  notice: ListNotice | null;
  /** 담지 못하면 이유를 돌려준다. */
  onAdd: (row: InventoryRow) => string | null;
  /** 무게와 자세까지 입력하는 창을 이 창 위에 연다. */
  onEditDetails: (row: InventoryRow) => void;
  onQuantity: (rowId: string, quantity: number) => void;
  onRemove: (rowId: string) => void;
  onClose: () => void;
  onRestoreFocus: () => void;
}

/** 짐을 그림으로 찾고 크기를 정해 이어서 담는 창. */
export default function AssetPickerDialog({
  data,
  draft,
  notice,
  onAdd,
  onEditDetails,
  onQuantity,
  onRemove,
  onClose,
  onRestoreFocus,
}: AssetPickerDialogProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const configHeadingRef = useRef<HTMLHeadingElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const trayButtonRef = useRef<HTMLButtonElement>(null);
  const [filter, setFilter] = useState<AssetFilter>(INITIAL_FILTER);
  const [picked, setPicked] = useState<Asset | null>(null);
  /** 좁은 화면에서 목록 대신 크기 입력을 보여주는 중이다. */
  const [configOnly, setConfigOnly] = useState(false);
  /** 고르는 화면 대신 담은 짐만 보여주는 중이다. */
  const [trayOpen, setTrayOpen] = useState(false);

  const { assets, similar } = findAssets(data, filter);
  const kindCounts = countKinds(data, filter);
  const query = filter.query.trim();
  const packingHint = findPackingHint(query);
  const total = draft.rows.reduce((sum, row) => sum + row.quantity, 0);
  const counts = new Map<string, number>();
  for (const row of draft.rows) {
    const key = row.kind === 'item' ? row.itemId : row.variantId;
    if (key) counts.set(key, (counts.get(key) ?? 0) + row.quantity);
  }

  const changeFilter = (next: AssetFilter) => {
    setFilter(next);
    gridRef.current?.scrollTo({ top: 0 });
  };
  const pick = (asset: Asset) => {
    flushSync(() => {
      setPicked(asset);
      setConfigOnly(!window.matchMedia(WIDE_QUERY).matches);
    });
    configHeadingRef.current?.focus({ preventScroll: true });
  };
  const showList = () => {
    flushSync(() => setConfigOnly(false));
    const card = gridRef.current?.querySelector<HTMLElement>(
      `[data-asset="${picked?.key}"]`
    );
    (card ?? titleRef.current)?.focus();
  };
  useDismissOnBack(configOnly, showList);

  const openTray = () => {
    if (draft.rows.length === 0) return;
    flushSync(() => setTrayOpen(true));
    titleRef.current?.focus();
  };
  const closeTray = () => {
    flushSync(() => setTrayOpen(false));
    trayButtonRef.current?.focus();
  };
  useDismissOnBack(trayOpen, closeTray);
  const removeFromTray = (rowId: string) => {
    onRemove(rowId);
    // 마지막 짐을 지우면 빈 목록 대신 고르던 화면으로 돌아간다.
    if (draft.rows.length === 1) closeTray();
    else titleRef.current?.focus();
  };

  const add = (row: InventoryRow) => {
    const error = onAdd(row);
    if (!error && configOnly) showList();
    return error;
  };
  const addCustom = () =>
    onEditDetails(
      createCustomRow('new', 'item', {
        itemId: null,
        name: query,
        spaceId: filter.spaceId === ALL ? 'living' : filter.spaceId,
      })
    );

  // 잔짐 박스는 가구 뒤에 모아 보여준다.
  const trayRows = [
    ...draft.rows.filter(row => row.kind === 'item'),
    ...draft.rows.filter(row => row.kind === 'box'),
  ];

  return (
    <Dialog
      open
      onOpenChange={open => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        onOpenAutoFocus={event => {
          // 휴대폰 키보드가 그림을 가리지 않게 검색 칸 대신 제목에서 시작한다.
          event.preventDefault();
          titleRef.current?.focus();
        }}
        onCloseAutoFocus={event => {
          event.preventDefault();
          onRestoreFocus();
        }}
        onEscapeKeyDown={event => {
          if (!trayOpen && !configOnly) return;
          event.preventDefault();
          if (trayOpen) closeTray();
          else showList();
        }}
        className="motion-reduce:data-open:animate-none flex h-[min(90dvh,54rem)] w-[min(94vw,74rem)] flex-col gap-0 overflow-hidden p-0 max-lg:inset-0 max-lg:h-dvh max-lg:w-full max-lg:translate-x-0 max-lg:translate-y-0 max-lg:rounded-none max-lg:border-0 sm:p-0 [&>[aria-label=닫기]]:grid [&>[aria-label=닫기]]:size-11 [&>[aria-label=닫기]]:place-items-center"
      >
        <div
          className={cn(
            'flex flex-col gap-3 border-b border-hairline-soft px-4 pt-4 pb-3 lg:px-5',
            configOnly && 'max-lg:pb-4',
            trayOpen && 'pb-4'
          )}
        >
          <div
            className={cn(
              'flex gap-3 pe-12 lg:items-center',
              trayOpen ? 'items-center' : 'flex-col lg:flex-row lg:gap-6'
            )}
          >
            <DialogTitle
              ref={titleRef}
              tabIndex={-1}
              className="shrink-0 text-lg leading-snug outline-none"
            >
              {trayOpen ? '담은 짐' : '그림 보고 짐 고르기'}
            </DialogTitle>
            {trayOpen ? (
              <p className="text-sm text-muted-foreground tabular-nums">
                총 {total}개
              </p>
            ) : null}
            <DialogDescription className="sr-only">
              {trayOpen
                ? '담은 짐의 수량을 고치거나 지울 수 있어요.'
                : '그림을 고르고 크기와 수량을 정해 담아요. 창을 닫지 않고 이어서 담을 수 있어요.'}
            </DialogDescription>
            <Input
              type="search"
              autoComplete="off"
              aria-label="그림에서 짐 찾기"
              placeholder="예: 소파, 자코모, 75인치 TV"
              value={filter.query}
              onChange={event =>
                changeFilter(setQuery(filter, event.target.value))
              }
              className={cn(
                'h-11 max-lg:-me-12 max-lg:w-auto lg:max-w-md',
                configOnly && 'max-lg:hidden',
                trayOpen && 'hidden'
              )}
            />
          </div>
          <div
            className={cn(
              'flex flex-col gap-1.5 max-lg:-me-4',
              configOnly && 'max-lg:hidden',
              trayOpen && 'hidden'
            )}
          >
            <FilterChips
              label="공간"
              options={SPACE_OPTIONS}
              value={filter.spaceId}
              onChange={spaceId =>
                changeFilter(setSpace(data, filter, spaceId))
              }
            />
            <FilterChips
              label="종류"
              options={KIND_OPTIONS}
              value={filter.kind}
              getCount={kind =>
                // 박스는 공간이 없어 언제나 고를 수 있다.
                kind === ALL || kind === 'box' ? 1 : (kindCounts.get(kind) ?? 0)
              }
              onChange={kind => changeFilter(setKind(filter, kind))}
            />
          </div>
        </div>

        {/* 담은 짐을 보고 돌아와도 스크롤과 입력하던 크기가 남도록 숨기기만 한다. */}
        <div className={cn('flex min-h-0 flex-1', trayOpen && 'hidden')}>
          <div
            ref={gridRef}
            role="region"
            aria-label="짐 그림 목록"
            className={cn(
              'panel-scrollbar min-w-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3 lg:px-5',
              configOnly && 'max-lg:hidden'
            )}
          >
            <p
              aria-live="polite"
              className="pb-2 text-caption text-muted-foreground"
            >
              {similar
                ? '정확히 맞는 짐이 없어 비슷한 품목을 보여드려요.'
                : `${assets.length}종`}
            </p>
            {packingHint ? (
              <p className="mb-3 rounded-lg bg-surface p-3 text-sm leading-relaxed break-keep">
                {PACKING_HINTS[packingHint]}
              </p>
            ) : null}
            {assets.length > 0 ? (
              <ul className="grid grid-cols-2 gap-2 min-[30rem]:grid-cols-3 md:grid-cols-4">
                {assets.map(asset => {
                  const count = counts.get(asset.key) ?? 0;
                  const selected = picked?.key === asset.key;
                  return (
                    <li key={asset.key} className="min-w-0">
                      <button
                        type="button"
                        data-asset={asset.key}
                        aria-pressed={selected}
                        onClick={() => pick(asset)}
                        className={cn(
                          'relative flex h-full w-full cursor-pointer flex-col rounded-xl border p-2 text-start transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                          selected
                            ? 'border-primary bg-cream-soft ring-1 ring-primary ring-inset'
                            : 'border-hairline bg-canvas hover:border-hairline-strong'
                        )}
                      >
                        <AssetImage
                          src={
                            asset.kind === 'item'
                              ? getAssetImage(asset.item.id, asset.variantId)
                              : getBoxImage(asset.variant.id)
                          }
                          className="aspect-4/3 w-full rounded-lg bg-cream-soft object-contain p-1"
                        />
                        <span className="flex flex-col gap-0.5 px-1 pt-2 pb-1">
                          <span className="text-body-sm font-semibold break-keep wrap-anywhere">
                            {asset.kind === 'item'
                              ? asset.item.name
                              : asset.variant.label}{' '}
                          </span>
                          <span className="text-caption text-muted-foreground tabular-nums break-keep">
                            {asset.kind === 'item' && filter.spaceId === ALL
                              ? `${getSpaceLabel(asset.item.spaceId)} · `
                              : ''}
                            {describeAsset(asset)}{' '}
                          </span>
                        </span>
                        {count > 0 ? (
                          <span className="absolute top-3 right-3 rounded-full bg-primary-deep px-2 py-0.5 text-xs font-semibold text-on-primary tabular-nums">
                            {count}개 담음
                          </span>
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="flex flex-col items-start gap-3 rounded-xl bg-surface p-4 text-sm leading-relaxed break-keep">
                <p>찾는 짐이 없어요. 이름과 크기를 직접 입력할 수 있어요.</p>
                <div className="flex flex-wrap gap-2">
                  {filter.spaceId !== ALL || filter.kind !== ALL ? (
                    <Button
                      type="button"
                      variant="onCream"
                      className="h-11"
                      onClick={() =>
                        changeFilter({ ...INITIAL_FILTER, query: filter.query })
                      }
                    >
                      전체에서 찾기
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="cream"
                    className="h-auto min-h-11 whitespace-normal wrap-anywhere"
                    onClick={addCustom}
                  >
                    {query ? `${query} 직접 입력` : '직접 입력'}
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div
            className={cn(
              'flex min-h-0 w-full flex-col lg:w-[24rem] lg:shrink-0 lg:border-s lg:border-hairline-soft',
              !configOnly && 'max-lg:hidden'
            )}
          >
            {picked ? (
              <AssetConfig
                key={`${picked.key}:${picked.kind === 'item' ? picked.variantId : ''}`}
                asset={picked}
                data={data}
                headingRef={configHeadingRef}
                onAdd={add}
                onEditDetails={onEditDetails}
                onBack={showList}
              />
            ) : (
              <p className="m-auto max-w-60 p-6 text-center text-body-sm text-muted-foreground break-keep">
                그림을 고르면 여기에서 크기와 수량을 정할 수 있어요.
              </p>
            )}
          </div>
        </div>

        {trayOpen ? (
          <ul
            aria-label="담은 짐"
            className="panel-scrollbar grid min-h-0 flex-1 content-start gap-x-8 overflow-y-auto overscroll-contain px-4 pb-3 min-[56rem]:grid-cols-2 lg:px-5"
          >
            {trayRows.map(row => {
              const label = getRowLabel(row);
              return (
                <li
                  key={row.id}
                  className="flex min-w-0 items-center gap-2 border-b border-hairline-soft py-1.5"
                >
                  <AssetImage
                    src={
                      row.kind === 'item'
                        ? getAssetImage(row.itemId, row.variantId)
                        : getBoxImage(row.variantId)
                    }
                    className="h-10 w-13 shrink-0 object-contain"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-body-sm font-medium wrap-anywhere">
                      {row.name}
                    </p>
                    <p className="text-caption text-muted-foreground tabular-nums break-keep">
                      {row.size.widthMm > 0
                        ? formatSize(row.size)
                        : '크기 미입력'}
                    </p>
                  </div>
                  <QuantityInput
                    compact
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
                    aria-label={`${label} 삭제`}
                    onClick={() => removeFromTray(row.id)}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : null}

        <div className="border-t border-hairline bg-surface pb-[env(safe-area-inset-bottom)]">
          <div className="flex items-center gap-2 px-4 py-2 lg:px-5">
            <Button
              ref={trayButtonRef}
              type="button"
              variant="onCream"
              className="h-11 px-3 tabular-nums"
              aria-disabled={!trayOpen && draft.rows.length === 0}
              onClick={trayOpen ? closeTray : openTray}
            >
              {trayOpen ? (
                <>
                  <ChevronLeft aria-hidden="true" />짐 더 고르기
                </>
              ) : (
                <>
                  담은 짐 {total}개
                  <ChevronRight aria-hidden="true" />
                </>
              )}
            </Button>
            <div
              role="status"
              className={cn(
                'flex min-w-0 flex-1 items-center gap-1 text-caption leading-snug break-keep',
                notice?.tone === 'error' && 'text-destructive'
              )}
            >
              <span className="line-clamp-2">{notice?.text}</span>
              {notice?.onUndo ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="h-11 px-2 text-caption underline underline-offset-4"
                  onClick={() => {
                    notice.onUndo?.();
                    trayButtonRef.current?.focus();
                  }}
                >
                  실행 취소
                </Button>
              ) : null}
            </div>
            <Button
              type="button"
              variant="dark"
              className="h-11 px-5"
              onClick={onClose}
            >
              완료
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
