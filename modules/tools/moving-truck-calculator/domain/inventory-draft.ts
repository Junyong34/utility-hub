import { collectInventoryIssues, ORIENTATION_ORDER } from './inventory.ts';
import {
  MAX_NAME_LENGTH,
  MAX_ROW_QUANTITY,
  MIN_ROW_QUANTITY,
} from './limits.ts';
import type {
  InventoryDraft,
  InventoryRow,
  ItemPart,
  ItemSize,
  Orientation,
  ParseInventoryDraft,
  SerializeInventoryDraft,
  SpaceId,
  TopLoad,
  UnmeasuredItem,
} from './types.ts';

const DRAFT_VERSION = 2;
const LEGACY_DRAFT_VERSION = 1;

const SPACE_IDS: readonly SpaceId[] = [
  'living',
  'main-bedroom',
  'small-bedroom',
  'kids-room',
  'kitchen',
  'laundry',
  'balcony',
  'etc',
];
const ROW_KINDS = ['item', 'box'] as const;
const SIZE_BASES = ['body', 'packed'] as const;
const BOX_STATES = ['unknown', 'none', 'entered'] as const;

class InvalidDraftError extends Error {}

type JsonObject = Record<string, unknown>;

export const serializeInventoryDraft: SerializeInventoryDraft = draft =>
  JSON.stringify(draft);

export const parseInventoryDraft: ParseInventoryDraft = raw => {
  try {
    const stored = readObject(parseJson(raw));
    const version = readNumber(stored.version);
    if (version !== DRAFT_VERSION && version !== LEGACY_DRAFT_VERSION) {
      return { ok: false, reason: 'unsupported-version' };
    }

    const draft = readDraft(stored, version);
    // 전체 개수 초과는 사용자가 고칠 수 있도록 여기서 거부하지 않는다.
    return collectInventoryIssues(draft, 'reduced').length === 0
      ? { ok: true, draft }
      : { ok: false, reason: 'corrupt' };
  } catch (error) {
    if (error instanceof InvalidDraftError) {
      return { ok: false, reason: 'corrupt' };
    }
    throw error;
  }
};

function readDraft(stored: JsonObject, version: 1 | 2): InventoryDraft {
  const rows = readArray(stored.rows, readRow);
  const seenIds = new Set(rows.map(row => row.id));
  const unmeasured =
    version === LEGACY_DRAFT_VERSION
      ? []
      : readArray(stored.unmeasured, item => readUnmeasuredItem(item, seenIds));
  return {
    version: DRAFT_VERSION,
    dataVersion: readString(stored.dataVersion),
    rows,
    unmeasured,
    boxState: readOneOf(stored.boxState, BOX_STATES),
    excludedByRowId: readExcluded(stored.excludedByRowId, rows),
    pinnedCombinationId: readNullable(stored.pinnedCombinationId, readString),
  };
}

function readUnmeasuredItem(
  value: unknown,
  seenIds: Set<string>
): UnmeasuredItem {
  const item = readObject(value);
  const id = readString(item.id);
  if (id.trim() === '' || seenIds.has(id)) throw new InvalidDraftError();
  seenIds.add(id);
  const name = readString(item.name).trim();
  const { length } = [...name];
  if (length === 0 || length > MAX_NAME_LENGTH) throw new InvalidDraftError();
  const quantity = readNumber(item.quantity);
  if (
    !Number.isInteger(quantity) ||
    quantity < MIN_ROW_QUANTITY ||
    quantity > MAX_ROW_QUANTITY
  ) {
    throw new InvalidDraftError();
  }
  return {
    id,
    spaceId: readOneOf(item.spaceId, SPACE_IDS),
    itemId: readNullable(item.itemId, readString),
    name,
    quantity,
  };
}

function readExcluded(
  value: unknown,
  rows: InventoryRow[]
): Record<string, number> {
  const rowIds = new Set(rows.map(row => row.id));
  return Object.fromEntries(
    Object.entries(readObject(value))
      .filter(([rowId]) => rowIds.has(rowId))
      .map(([rowId, count]) => [rowId, readNumber(count)])
  );
}

function readRow(value: unknown): InventoryRow {
  const row = readObject(value);
  const separateTransport = readBoolean(row.separateTransport);
  const disposalPlanned =
    row.disposalPlanned === undefined
      ? false
      : readBoolean(row.disposalPlanned);
  if (separateTransport && disposalPlanned) throw new InvalidDraftError();
  return {
    id: readString(row.id),
    kind: readOneOf(row.kind, ROW_KINDS),
    spaceId: readOneOf(row.spaceId, SPACE_IDS),
    itemId: readNullable(row.itemId, readString),
    variantId: readNullable(row.variantId, readString),
    name: readString(row.name),
    ...readMeasurable(row),
    separateTransport,
    ...(disposalPlanned ? { disposalPlanned: true } : {}),
    parts: readNullable(row.parts, parts => readArray(parts, readPart)),
  };
}

function readPart(value: unknown): ItemPart {
  const part = readObject(value);
  return {
    id: readString(part.id),
    label: readString(part.label),
    ...readMeasurable(part),
  };
}

function readMeasurable(value: JsonObject): Omit<ItemPart, 'id' | 'label'> {
  return {
    size: readSize(value.size),
    sizeBasis: readOneOf(value.sizeBasis, SIZE_BASES),
    paddingMm: readNullable(value.paddingMm, readSize),
    quantity: readNumber(value.quantity),
    weightGrams: readNullable(value.weightGrams, readNumber),
    topLoad: readTopLoad(value.topLoad),
    orientations: readOrientations(value.orientations),
    ...(value.estimatedOrientations === undefined
      ? {}
      : {
          estimatedOrientations: readOrientations(value.estimatedOrientations),
        }),
  };
}

function readOrientations(value: unknown): Orientation[] {
  return readArray(value, orientation =>
    readOneOf(orientation, ORIENTATION_ORDER)
  );
}

function readSize(value: unknown): ItemSize {
  const size = readObject(value);
  return {
    widthMm: readNumber(size.widthMm),
    depthMm: readNumber(size.depthMm),
    heightMm: readNumber(size.heightMm),
  };
}

function readTopLoad(value: unknown): TopLoad {
  const topLoad = readObject(value);
  const kind = readOneOf(topLoad.kind, [
    'unspecified',
    'forbidden',
    'max',
  ] as const);
  return kind === 'max' ? { kind, grams: readNumber(topLoad.grams) } : { kind };
}

// ---- JSON 값 읽기 ----

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    throw new InvalidDraftError();
  }
}

function readObject(value: unknown): JsonObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new InvalidDraftError();
  }
  return value as JsonObject;
}

function readArray<T>(value: unknown, readItem: (item: unknown) => T): T[] {
  if (!Array.isArray(value)) throw new InvalidDraftError();
  return value.map(item => readItem(item));
}

function readNullable<T>(
  value: unknown,
  read: (value: unknown) => T
): T | null {
  return value === null ? null : read(value);
}

function readString(value: unknown): string {
  if (typeof value !== 'string') throw new InvalidDraftError();
  return value;
}

function readNumber(value: unknown): number {
  if (typeof value !== 'number') throw new InvalidDraftError();
  return value;
}

function readBoolean(value: unknown): boolean {
  if (typeof value !== 'boolean') throw new InvalidDraftError();
  return value;
}

function readOneOf<T extends string>(value: unknown, options: readonly T[]): T {
  const match = options.find(option => option === value);
  if (match === undefined) throw new InvalidDraftError();
  return match;
}
