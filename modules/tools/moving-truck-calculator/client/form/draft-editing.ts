import { getDefaultParts } from '../../domain/inventory.ts';
import { MAX_ROW_QUANTITY, MIN_ROW_QUANTITY } from '../../domain/limits.ts';
import { getDefaultSizePreset } from '../../domain/size-presets.ts';
import type {
  InventoryDraft,
  InventoryRow,
  ItemDefinition,
  ItemVariant,
  MovingDataSet,
  Orientation,
  SpaceId,
  UnmeasuredItem,
} from '../../domain/types.ts';

export const DEFAULT_ORIENTATIONS: Orientation[] = ['wdh', 'dwh'];

export type ReduceFilter = 'all' | 'disposal' | 'separate';

/** `separateTransport`가 켜지거나 폐기 예정이 꺼지면 `disposalPlanned` 키를 제거한다. */
function normalizeRowFlags(row: InventoryRow): InventoryRow {
  if (!row.disposalPlanned || row.separateTransport) {
    if (!('disposalPlanned' in row)) return row;
    const rest = { ...row };
    delete rest.disposalPlanned;
    return rest;
  }
  return { ...row, disposalPlanned: true };
}

/** 삭제를 취소할 때 필요한 값만 남긴다. */
export interface RemovedRows {
  entries: { row: InventoryRow; index: number; excluded: number }[];
}

export interface RemovalResult {
  draft: InventoryDraft;
  removed: RemovedRows;
}

export interface ExclusionChange {
  rowId: string;
  name: string;
  from: number;
  to: number;
}

export interface RemovedUnmeasured {
  item: UnmeasuredItem;
  index: number;
}

/** 같은 순간에 담아도 겹치지 않는 행 ID. 미측정 짐과도 나눠 쓴다. */
export function createRowId(
  rows: InventoryRow[],
  unmeasured: UnmeasuredItem[]
): string {
  const base = `row-${Date.now().toString(36)}`;
  const isUsed = (id: string) =>
    rows.some(row => row.id === id) || unmeasured.some(item => item.id === id);
  let id = base;
  for (let index = 2; isUsed(id); index += 1) id = `${base}-${index}`;
  return id;
}

export function createEmptyDraft(dataVersion: string): InventoryDraft {
  return {
    version: 2,
    dataVersion,
    rows: [],
    unmeasured: [],
    boxState: 'unknown',
    excludedByRowId: {},
    pinnedCombinationId: null,
  };
}

export function addUnmeasured(
  draft: InventoryDraft,
  item: UnmeasuredItem
): InventoryDraft {
  return {
    ...draft,
    unmeasured: [...draft.unmeasured, item],
  };
}

export function setUnmeasuredQuantity(
  draft: InventoryDraft,
  id: string,
  quantity: number
): InventoryDraft {
  const clamped = Math.max(
    MIN_ROW_QUANTITY,
    Math.min(MAX_ROW_QUANTITY, quantity)
  );
  return {
    ...draft,
    unmeasured: draft.unmeasured.map(item =>
      item.id === id ? { ...item, quantity: clamped } : item
    ),
  };
}

export function removeUnmeasured(
  draft: InventoryDraft,
  id: string
): { draft: InventoryDraft; removed: RemovedUnmeasured | null } {
  const index = draft.unmeasured.findIndex(item => item.id === id);
  if (index < 0) return { draft, removed: null };
  const item = draft.unmeasured[index];
  return {
    draft: {
      ...draft,
      unmeasured: draft.unmeasured.filter(entry => entry.id !== id),
    },
    removed: { item, index },
  };
}

export function restoreUnmeasured(
  draft: InventoryDraft,
  removed: RemovedUnmeasured
): InventoryDraft {
  if (draft.unmeasured.some(item => item.id === removed.item.id)) return draft;
  const unmeasured = [...draft.unmeasured];
  unmeasured.splice(
    Math.min(removed.index, unmeasured.length),
    0,
    removed.item
  );
  return { ...draft, unmeasured };
}

export function promoteUnmeasuredToRow(
  draft: InventoryDraft,
  unmeasuredId: string,
  row: InventoryRow
): InventoryDraft {
  return addRow(
    {
      ...draft,
      unmeasured: draft.unmeasured.filter(item => item.id !== unmeasuredId),
    },
    row
  );
}

export function countUnmeasured(draft: InventoryDraft): number {
  return draft.unmeasured.reduce((sum, item) => sum + item.quantity, 0);
}

/** 확인된 중량·적층·포장값은 행에 복사하지 않고 variantId로 찾게 둔다. */
export function createVariantRow(
  id: string,
  kind: InventoryRow['kind'],
  variant: ItemVariant,
  owner: { itemId: string | null; name: string; spaceId: SpaceId }
): InventoryRow {
  return {
    id,
    kind,
    ...owner,
    variantId: variant.id,
    size: variant.size,
    sizeBasis: variant.sizeBasis,
    paddingMm: null,
    quantity: 1,
    weightGrams: null,
    topLoad: { kind: 'unspecified' },
    orientations: variant.orientations,
    ...(variant.estimatedOrientations
      ? { estimatedOrientations: variant.estimatedOrientations }
      : {}),
    separateTransport: false,
    parts: getDefaultParts(variant),
  };
}

export function createCustomRow(
  id: string,
  kind: InventoryRow['kind'],
  owner: { itemId: string | null; name: string; spaceId: SpaceId }
): InventoryRow {
  return {
    id,
    kind,
    ...owner,
    variantId: null,
    size: { widthMm: 0, depthMm: 0, heightMm: 0 },
    sizeBasis: 'body',
    paddingMm: null,
    quantity: 1,
    weightGrams: null,
    topLoad: { kind: 'unspecified' },
    orientations: DEFAULT_ORIENTATIONS,
    separateTransport: false,
    parts: null,
  };
}

/** 규격 없이 담는 품목. 대표 참고 크기를 먼저 넣고, 기종 차이가 큰 짐은 비워 둔다. */
export function createOwnSizeRow(
  id: string,
  item: ItemDefinition
): InventoryRow {
  const row = createCustomRow(id, 'item', {
    itemId: item.id,
    name: item.name,
    spaceId: item.spaceId,
  });
  const preset =
    item.variants.length === 0 && !['monitor', 'stroller'].includes(item.id)
      ? getDefaultSizePreset(item.id)
      : null;
  return preset ? { ...row, size: preset.size } : row;
}

const BOX_OWNER = { itemId: null, name: '기타 박스', spaceId: 'etc' } as const;

/** 규격을 고르지 않은 박스는 바깥 크기를 직접 잰다. */
export function createBoxRow(
  id: string,
  preset: ItemVariant | null
): InventoryRow {
  return preset
    ? createVariantRow(id, 'box', preset, BOX_OWNER)
    : { ...createCustomRow(id, 'box', BOX_OWNER), sizeBasis: 'packed' };
}

export function addRow(
  draft: InventoryDraft,
  row: InventoryRow
): InventoryDraft {
  return {
    ...draft,
    rows: [...draft.rows, row],
    boxState: row.kind === 'box' ? 'entered' : draft.boxState,
  };
}

/** 수량 말고는 모두 같은 행이 있으면 그 행에 수량을 더한다. */
export function addOrMergeRow(
  draft: InventoryDraft,
  row: InventoryRow
): { draft: InventoryDraft; rowId: string } {
  const same = draft.rows.find(
    current =>
      current.quantity + row.quantity <= MAX_ROW_QUANTITY &&
      isEqual({ ...current, id: row.id, quantity: row.quantity }, row)
  );
  return same
    ? {
        draft: setQuantity(draft, same.id, same.quantity + row.quantity),
        rowId: same.id,
      }
    : { draft: addRow(draft, row), rowId: row.id };
}

/** 카드로 담은 그대로인 행이 있으면 수량만 늘린다. */
export function addVariantRow(
  draft: InventoryDraft,
  item: ItemDefinition,
  variant: ItemVariant,
  id: string
): { draft: InventoryDraft; rowId: string } {
  return addOrMergeRow(
    draft,
    createVariantRow(id, 'item', variant, {
      itemId: item.id,
      name: item.name,
      spaceId: item.spaceId,
    })
  );
}

export function replaceRow(
  draft: InventoryDraft,
  row: InventoryRow
): InventoryDraft {
  const normalized = normalizeRowFlags(row);
  const limit = normalized.separateTransport ? 0 : normalized.quantity;
  return {
    ...draft,
    rows: draft.rows.map(current =>
      current.id === normalized.id ? normalized : current
    ),
    excludedByRowId: withExcluded(
      draft.excludedByRowId,
      normalized.id,
      Math.min(draft.excludedByRowId[normalized.id] ?? 0, limit)
    ),
  };
}

export function setDisposalPlanned(
  draft: InventoryDraft,
  rowId: string,
  disposalPlanned: boolean
): InventoryDraft {
  const row = draft.rows.find(current => current.id === rowId);
  if (!row) return draft;
  return replaceRow(draft, {
    ...row,
    separateTransport: disposalPlanned ? false : row.separateTransport,
    disposalPlanned,
  });
}

export function setSeparateTransport(
  draft: InventoryDraft,
  rowId: string,
  separateTransport: boolean
): InventoryDraft {
  const row = draft.rows.find(current => current.id === rowId);
  if (!row) return draft;
  return replaceRow(draft, {
    ...row,
    separateTransport,
    ...(separateTransport ? { disposalPlanned: false } : {}),
  });
}

export function excludeDisposalPlanned(draft: InventoryDraft): InventoryDraft {
  return excludeRows(
    draft,
    draft.rows.filter(row => row.disposalPlanned).map(({ id }) => id)
  );
}

/** 줄인 목록에서 이 짐들을 수량까지 모두 뺀다. 원래 목록은 그대로다. */
export function excludeRows(
  draft: InventoryDraft,
  rowIds: readonly string[]
): InventoryDraft {
  let excludedByRowId = draft.excludedByRowId;
  for (const row of draft.rows) {
    if (rowIds.includes(row.id) && !row.separateTransport) {
      excludedByRowId = withExcluded(excludedByRowId, row.id, row.quantity);
    }
  }
  return excludedByRowId === draft.excludedByRowId
    ? draft
    : { ...draft, excludedByRowId };
}

export function filterReduceRows(
  rows: readonly InventoryRow[],
  filter: ReduceFilter
): InventoryRow[] {
  if (filter === 'disposal') {
    return rows.filter(
      row => Boolean(row.disposalPlanned) && !row.separateTransport
    );
  }
  if (filter === 'separate') {
    return rows.filter(row => row.separateTransport);
  }
  return [...rows];
}

export function countReduceFilterRows(
  rows: readonly InventoryRow[]
): Record<ReduceFilter, number> {
  let disposal = 0;
  let separate = 0;
  for (const row of rows) {
    if (row.separateTransport) separate += 1;
    else if (row.disposalPlanned) disposal += 1;
  }
  return { all: rows.length, disposal, separate };
}

export function setQuantity(
  draft: InventoryDraft,
  rowId: string,
  quantity: number
): InventoryDraft {
  const row = draft.rows.find(current => current.id === rowId);
  return row && row.quantity !== quantity
    ? replaceRow(draft, { ...row, quantity })
    : draft;
}

function removeRows(
  draft: InventoryDraft,
  shouldRemove: (row: InventoryRow) => boolean
): RemovalResult {
  const entries = draft.rows.flatMap((row, index) =>
    shouldRemove(row)
      ? [{ row, index, excluded: draft.excludedByRowId[row.id] ?? 0 }]
      : []
  );
  if (entries.length === 0) return { draft, removed: { entries } };

  const rows = draft.rows.filter(row => !shouldRemove(row));
  const removedIds = new Set(entries.map(entry => entry.row.id));
  const lostLastBox =
    draft.boxState === 'entered' && !rows.some(row => row.kind === 'box');
  return {
    draft: {
      ...draft,
      rows,
      boxState: lostLastBox ? 'unknown' : draft.boxState,
      excludedByRowId: Object.fromEntries(
        Object.entries(draft.excludedByRowId).filter(
          ([id]) => !removedIds.has(id)
        )
      ),
    },
    removed: { entries },
  };
}

export function removeRow(draft: InventoryDraft, rowId: string): RemovalResult {
  return removeRows(draft, row => row.id === rowId);
}

export function restoreRows(
  draft: InventoryDraft,
  removed: RemovedRows
): InventoryDraft {
  const rows = [...draft.rows];
  let excludedByRowId = draft.excludedByRowId;
  for (const { row, index, excluded } of removed.entries) {
    if (rows.some(current => current.id === row.id)) continue;
    rows.splice(Math.min(index, rows.length), 0, row);
    excludedByRowId = withExcluded(excludedByRowId, row.id, excluded);
  }
  return {
    ...draft,
    rows,
    excludedByRowId,
    boxState: rows.some(row => row.kind === 'box') ? 'entered' : draft.boxState,
  };
}

/** 박스를 담은 채 없음·모름을 고르면 담은 박스를 뺀다. */
export function chooseBoxState(
  draft: InventoryDraft,
  boxState: 'none' | 'unknown'
): RemovalResult {
  const result = removeRows(draft, row => row.kind === 'box');
  return { ...result, draft: { ...result.draft, boxState } };
}

export function setExcluded(
  draft: InventoryDraft,
  rowId: string,
  quantity: number
): InventoryDraft {
  const row = draft.rows.find(current => current.id === rowId);
  if (!row || row.separateTransport) return draft;
  return {
    ...draft,
    excludedByRowId: withExcluded(
      draft.excludedByRowId,
      rowId,
      Math.max(0, Math.min(quantity, row.quantity))
    ),
  };
}

export function hasExclusions(draft: InventoryDraft): boolean {
  return Object.values(draft.excludedByRowId).some(quantity => quantity > 0);
}

export function clearExclusions(draft: InventoryDraft): InventoryDraft {
  return { ...draft, excludedByRowId: {} };
}

export function applyExclusions(draft: InventoryDraft): InventoryDraft {
  const rows = draft.rows.flatMap(row => {
    const quantity = row.quantity - (draft.excludedByRowId[row.id] ?? 0);
    return quantity > 0 || row.separateTransport ? [{ ...row, quantity }] : [];
  });
  const disposedAllBoxes =
    draft.boxState === 'entered' && !rows.some(row => row.kind === 'box');
  return {
    ...draft,
    rows,
    boxState: disposedAllBoxes ? 'none' : draft.boxState,
    excludedByRowId: {},
  };
}

/** 원본을 고쳐 비교안의 제외 수량이 달라진 행. */
export function listExclusionChanges(
  before: InventoryDraft,
  after: InventoryDraft
): ExclusionChange[] {
  return before.rows.flatMap(row => {
    const from = before.excludedByRowId[row.id] ?? 0;
    const to = after.excludedByRowId[row.id] ?? 0;
    return from === to ? [] : [{ rowId: row.id, name: row.name, from, to }];
  });
}

export function countPieces(draft: InventoryDraft): {
  items: number;
  boxes: number;
} {
  const count = (kind: InventoryRow['kind']) =>
    draft.rows
      .filter(row => row.kind === kind && !row.separateTransport)
      .reduce((sum, row) => sum + row.quantity, 0);
  return { items: count('item'), boxes: count('box') };
}

/** 저장한 뒤 기준 자료가 바뀐 규격은 저장한 크기를 직접 입력으로 남긴다. */
export function reconcileWithData(
  draft: InventoryDraft,
  data: MovingDataSet
): { draft: InventoryDraft; changedRowIds: string[] } {
  const changedRowIds: string[] = [];
  const rows = draft.rows.map(row => {
    const item = data.items.find(current => current.id === row.itemId);
    const variants =
      row.kind === 'box' ? data.boxPresets : (item?.variants ?? []);
    const variant = variants.find(current => current.id === row.variantId);
    const lostItem = row.itemId !== null && !item;
    const lostVariant =
      row.variantId !== null &&
      (!variant ||
        !isEqual(variant.size, row.size) ||
        variant.sizeBasis !== row.sizeBasis);
    if (!lostItem && !lostVariant) return row;
    changedRowIds.push(row.id);
    return {
      ...row,
      itemId: lostItem ? null : row.itemId,
      variantId: lostVariant ? null : row.variantId,
    };
  });
  const lostPin =
    draft.pinnedCombinationId !== null &&
    !data.combinations.some(({ id }) => id === draft.pinnedCombinationId);
  let unmeasuredChanged = false;
  const unmeasured = draft.unmeasured.map(entry => {
    if (
      entry.itemId === null ||
      data.items.some(current => current.id === entry.itemId)
    )
      return entry;
    unmeasuredChanged = true;
    return { ...entry, itemId: null };
  });
  if (
    changedRowIds.length === 0 &&
    !lostPin &&
    !unmeasuredChanged &&
    draft.dataVersion === data.version
  )
    return { draft, changedRowIds };
  return {
    draft: {
      ...draft,
      dataVersion: data.version,
      rows,
      unmeasured,
      pinnedCombinationId: lostPin ? null : draft.pinnedCombinationId,
    },
    changedRowIds,
  };
}

export function hasPossibleWasherDuplicate(rows: InventoryRow[]): boolean {
  const names = rows
    .filter(row => !row.separateTransport)
    .map(row => row.name.replaceAll(' ', ''));
  const isTower = (name: string) => name.includes('건조타워');
  return (
    names.some(isTower) &&
    names.some(name => !isTower(name) && /세탁기|건조기/.test(name))
  );
}

function withExcluded(
  excluded: Record<string, number>,
  rowId: string,
  quantity: number
): Record<string, number> {
  const next = { ...excluded };
  if (quantity > 0) next[rowId] = quantity;
  else delete next[rowId];
  return next;
}

/** 저장하는 값은 순수 데이터라 구조만 비교하면 된다. */
function isEqual(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (
    typeof left !== 'object' ||
    typeof right !== 'object' ||
    left === null ||
    right === null
  )
    return false;
  const leftEntries = Object.entries(left);
  const rightValues = new Map(Object.entries(right));
  return (
    leftEntries.length === rightValues.size &&
    leftEntries.every(
      ([key, value]) =>
        rightValues.has(key) && isEqual(value, rightValues.get(key))
    )
  );
}
