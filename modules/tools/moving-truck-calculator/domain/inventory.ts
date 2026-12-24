import type {
  BundleWeightFloor,
  EstimateRule,
  InventoryDraft,
  InventoryIssue,
  InventoryRow,
  ItemPart,
  ItemSize,
  ItemVariant,
  MovingDataSet,
  NormalizeInventory,
  Orientation,
  PlanId,
  TopLoad,
  TransportUnit,
  UnitStacking,
  UnitWeight,
} from './types.ts';

type IssueReason = InventoryIssue['reason'];
type FieldIssue = Omit<InventoryIssue, 'rowId'>;

/** 부품과 원본이 함께 갖는 입력. */
type Measurable = Pick<
  ItemPart,
  | 'size'
  | 'sizeBasis'
  | 'paddingMm'
  | 'quantity'
  | 'weightGrams'
  | 'topLoad'
  | 'orientations'
>;

type UnitTemplate = Omit<TransportUnit, 'id'>;

interface RowReference {
  variant: ItemVariant | null;
  estimate: EstimateRule | null;
  isBoxPreset: boolean;
  requiresSpecialist: boolean;
}

const MAX_NAME_LENGTH = 40;
const MAX_SIDE_MM = 10_000;
const MAX_WEIGHT_GRAMS = 10_000_000;
const MAX_ROW_QUANTITY = 200;
const MAX_TOTAL_UNITS = 500;

const SIZE_FIELDS = ['widthMm', 'depthMm', 'heightMm'] as const;

/** `Orientation`의 선언 순서. */
export const ORIENTATION_ORDER: readonly Orientation[] = [
  'wdh',
  'dwh',
  'whd',
  'hwd',
  'dhw',
  'hdw',
];

/** 규격을 담을 때 처음부터 나눠 둘 부품. 통째로 옮기는 규격이면 null. */
export function getDefaultParts({
  movesInParts,
  parts,
}: ItemVariant): ItemPart[] | null {
  if (!movesInParts || !parts) return null;
  return parts.map(part => {
    const copy = { ...part };
    delete copy.estimatedOrientations;
    return copy;
  });
}

export const normalizeInventory: NormalizeInventory = (draft, data, planId) => {
  const issues = collectInventoryIssues(draft, planId);
  const limitIssue = findTotalLimitIssue(draft, planId);
  if (limitIssue) issues.push(limitIssue);
  if (issues.length > 0) return { ok: false, issues };

  const units: TransportUnit[] = [];
  const bundleWeightFloors: BundleWeightFloor[] = [];
  const separateRowIds: string[] = [];

  for (const row of draft.rows) {
    if (row.separateTransport) {
      separateRowIds.push(row.id);
      continue;
    }

    const reference = findReference(row, data);
    const templates = row.parts
      ? row.parts.flatMap(part => createPartTemplates(row, part, reference))
      : [createWholeTemplate(row, reference)];
    const floorGrams = findBundleFloorGrams(row, reference);
    const count = row.quantity - getExcluded(draft, row.id, planId);

    // 앞 순번을 남겨 원본과 비교안에서 같은 짐이 같은 ID를 갖게 한다.
    for (let copy = 0; copy < count; copy += 1) {
      const copyUnits = templates.map((template, index) => ({
        ...template,
        id: `${row.id}:${copy}:${index}`,
        packedSize: { ...template.packedSize },
        weight: { ...template.weight },
        stacking: { ...template.stacking },
        orientations: [...template.orientations],
      }));
      units.push(...copyUnits);
      if (floorGrams !== null) {
        bundleWeightFloors.push({
          unitIds: copyUnits.map(unit => unit.id),
          grams: floorGrams,
        });
      }
    }
  }

  return {
    ok: true,
    units,
    bundleWeightFloors,
    separateRowIds,
    boxesUnknown: isBoxesUnknown(draft),
  };
};

/** 행 ID, 입력 범위, 제외 수량의 오류. 전체 500개 한도는 포함하지 않는다. */
export function collectInventoryIssues(
  draft: InventoryDraft,
  planId: PlanId
): InventoryIssue[] {
  const seenIds = new Set<string>();

  return draft.rows.flatMap(row => {
    const issues = checkId(row.id, 'id', seenIds);
    if (!row.separateTransport) {
      issues.push(...checkRow(row));
      issues.push(
        ...checkNumber(
          getExcluded(draft, row.id, planId),
          'excluded',
          0,
          isValidQuantity(row.quantity) ? row.quantity : MAX_ROW_QUANTITY
        )
      );
    }
    return issues.map(issue => ({ rowId: row.id, ...issue }));
  });
}

// ---- 검사 ----

function checkRow(row: InventoryRow): FieldIssue[] {
  const issues = [...checkText(row.name, 'name'), ...checkMeasurable(row, '')];
  if (!row.parts) return issues;
  if (row.parts.length === 0) {
    issues.push({ field: 'parts', reason: 'required' });
  }

  const seenPartIds = new Set<string>();
  row.parts.forEach((part, index) => {
    const prefix = `parts.${index}.`;
    issues.push(
      ...checkId(part.id, `${prefix}id`, seenPartIds),
      ...checkText(part.label, `${prefix}label`),
      ...checkMeasurable(part, prefix)
    );
  });
  return issues;
}

function checkMeasurable(value: Measurable, prefix: string): FieldIssue[] {
  const { size, paddingMm, topLoad } = value;
  const issues = SIZE_FIELDS.flatMap(field =>
    checkNumber(size[field], `${prefix}size.${field}`, 1, MAX_SIDE_MM)
  );
  if (paddingMm) {
    issues.push(
      ...SIZE_FIELDS.flatMap(field =>
        checkNumber(
          paddingMm[field],
          `${prefix}paddingMm.${field}`,
          0,
          MAX_SIDE_MM
        )
      )
    );
  }
  issues.push(
    ...checkNumber(value.quantity, `${prefix}quantity`, 1, MAX_ROW_QUANTITY)
  );
  if (value.weightGrams !== null) {
    issues.push(
      ...checkNumber(
        value.weightGrams,
        `${prefix}weightGrams`,
        1,
        MAX_WEIGHT_GRAMS
      )
    );
  }
  if (topLoad.kind === 'max') {
    issues.push(
      ...checkNumber(
        topLoad.grams,
        `${prefix}topLoad.grams`,
        0,
        MAX_WEIGHT_GRAMS
      )
    );
  }
  if (value.orientations.length === 0) {
    issues.push({ field: `${prefix}orientations`, reason: 'required' });
  }
  return issues;
}

function checkId(id: string, field: string, seen: Set<string>): FieldIssue[] {
  if (id.trim() === '') return [{ field, reason: 'required' }];
  if (seen.has(id)) return [{ field, reason: 'duplicate-id' }];
  seen.add(id);
  return [];
}

function checkText(text: string, field: string): FieldIssue[] {
  const { length } = [...text.trim()];
  if (length === 0) return [{ field, reason: 'required' }];
  if (length > MAX_NAME_LENGTH) return [{ field, reason: 'out-of-range' }];
  return [];
}

function checkNumber(
  value: number,
  field: string,
  min: number,
  max: number
): FieldIssue[] {
  const reason = findNumberProblem(value, min, max);
  return reason ? [{ field, reason }] : [];
}

function findNumberProblem(
  value: number,
  min: number,
  max: number
): IssueReason | null {
  if (!Number.isInteger(value)) return 'invalid-number';
  return value < min || value > max ? 'out-of-range' : null;
}

function isValidQuantity(quantity: number): boolean {
  return findNumberProblem(quantity, 1, MAX_ROW_QUANTITY) === null;
}

function findTotalLimitIssue(
  draft: InventoryDraft,
  planId: PlanId
): InventoryIssue | null {
  let total = 0;
  for (const row of draft.rows) {
    if (row.separateTransport) continue;
    total += countUnits(row, getExcluded(draft, row.id, planId));
    if (total > MAX_TOTAL_UNITS) {
      return { rowId: row.id, field: 'quantity', reason: 'quantity-limit' };
    }
  }
  return null;
}

/** 수량이 잘못된 행은 그 오류로 알리므로 한도에는 세지 않는다. */
function countUnits(row: InventoryRow, excluded: number): number {
  const partQuantities = row.parts?.map(part => part.quantity) ?? [1];
  if (
    ![row.quantity, ...partQuantities].every(isValidQuantity) ||
    findNumberProblem(excluded, 0, row.quantity) !== null
  ) {
    return 0;
  }
  const unitsPerCopy = partQuantities.reduce((sum, count) => sum + count, 0);
  return (row.quantity - excluded) * unitsPerCopy;
}

function getExcluded(
  draft: InventoryDraft,
  rowId: string,
  planId: PlanId
): number {
  return planId === 'reduced' && Object.hasOwn(draft.excludedByRowId, rowId)
    ? draft.excludedByRowId[rowId]
    : 0;
}

function isBoxesUnknown(draft: InventoryDraft): boolean {
  if (draft.boxState === 'none') return false;
  return (
    draft.boxState === 'unknown' || !draft.rows.some(row => row.kind === 'box')
  );
}

// ---- 변환 ----

function findReference(row: InventoryRow, data: MovingDataSet): RowReference {
  const isBox = row.kind === 'box';
  const item = isBox
    ? undefined
    : data.items.find(candidate => candidate.id === row.itemId);
  const variants = isBox ? data.boxPresets : (item?.variants ?? []);
  const variant = variants.find(({ id }) => id === row.variantId) ?? null;

  return {
    variant,
    estimate:
      data.estimates.find(rule => rule.variantId === row.variantId) ?? null,
    isBoxPreset: isBox && variant !== null,
    requiresSpecialist: item?.requiresSpecialist ?? false,
  };
}

function createWholeTemplate(
  row: InventoryRow,
  reference: RowReference
): UnitTemplate {
  return {
    rowId: row.id,
    partId: null,
    itemId: row.itemId,
    label: row.name.trim(),
    ...resolvePacking(row, reference),
    weight: resolveWeight(row, reference),
    stacking: resolveStacking(row, reference),
    orientations: sortOrientations(row.orientations),
    ...resolveEstimatedOrientations(row, reference.variant),
    requiresSpecialist: reference.requiresSpecialist,
  };
}

/** 원본 규격의 값은 부품과 크기가 달라 부품에 적용하지 않는다. */
function createPartTemplates(
  row: InventoryRow,
  part: ItemPart,
  { variant, requiresSpecialist }: RowReference
): UnitTemplate[] {
  const variantPart = variant?.parts?.find(({ id }) => id === part.id);
  const template: UnitTemplate = {
    rowId: row.id,
    partId: part.id,
    itemId: row.itemId,
    label: `${row.name.trim()} · ${part.label.trim()}`,
    ...resolvePacking(part, null),
    weight: toKnownWeight(part.weightGrams) ?? { kind: 'unknown' },
    stacking: toStacking(part.topLoad) ?? { kind: 'unknown' },
    orientations: sortOrientations(part.orientations),
    ...resolveEstimatedOrientations(part, variantPart),
    requiresSpecialist,
  };
  return Array.from({ length: part.quantity }, () => template);
}

function resolvePacking(
  value: Measurable,
  reference: RowReference | null
): Pick<TransportUnit, 'packedSize' | 'padding'> {
  if (value.sizeBasis === 'packed') {
    return { packedSize: value.size, padding: 'included' };
  }

  const variant = reference?.variant;
  const confirmed =
    value.paddingMm ??
    (variant?.sizeBasis === 'body' ? variant.paddingMm : null);
  if (confirmed) {
    return { packedSize: addSize(value.size, confirmed), padding: 'included' };
  }

  const estimated = reference?.estimate?.paddingMm;
  return estimated
    ? { packedSize: addSize(value.size, estimated), padding: 'estimated' }
    : { packedSize: value.size, padding: 'missing' };
}

function resolveWeight(
  row: InventoryRow,
  { variant, estimate }: RowReference
): UnitWeight {
  const known = toKnownWeight(row.weightGrams ?? variant?.weightGrams ?? null);
  if (known) return known;
  if (!estimate?.weight) return { kind: 'unknown' };
  const { defaultGrams, conservativeGrams } = estimate.weight;
  return { kind: 'estimated', grams: defaultGrams, conservativeGrams };
}

function resolveStacking(
  row: InventoryRow,
  { variant, estimate, isBoxPreset }: RowReference
): UnitStacking {
  const confirmed =
    toStacking(row.topLoad) ?? (variant ? toStacking(variant.topLoad) : null);
  if (confirmed) return confirmed;
  if (!isBoxPreset || !estimate?.stacking) return { kind: 'unknown' };
  const { maxLayers, maxUnitWeightGrams } = estimate.stacking;
  return {
    kind: 'estimated-layers',
    groupId: estimate.variantId,
    maxLayers,
    maxUnitWeightGrams,
  };
}

/** 사용자가 끈 자세는 추정으로도 남기지 않는다. */
function resolveEstimatedOrientations(
  piece: { orientations: Orientation[] },
  source: { estimatedOrientations?: Orientation[] } | undefined | null
): Pick<TransportUnit, 'estimatedOrientations'> {
  const estimated = sortOrientations(piece.orientations).filter(orientation =>
    source?.estimatedOrientations?.includes(orientation)
  );
  return estimated.length > 0 ? { estimatedOrientations: estimated } : {};
}

function findBundleFloorGrams(
  row: InventoryRow,
  { variant }: RowReference
): number | null {
  const hasUnknownPart = row.parts?.some(part => part.weightGrams === null);
  if (!hasUnknownPart) return null;
  return row.weightGrams ?? variant?.weightGrams ?? null;
}

function toKnownWeight(grams: number | null): UnitWeight | null {
  return grams === null ? null : { kind: 'known', grams };
}

function toStacking(topLoad: TopLoad): UnitStacking | null {
  switch (topLoad.kind) {
    case 'unspecified':
      return null;
    case 'forbidden':
      return { kind: 'forbidden' };
    case 'max':
      return { kind: 'max-load', grams: topLoad.grams };
  }
}

function sortOrientations(orientations: Orientation[]): Orientation[] {
  return ORIENTATION_ORDER.filter(value => orientations.includes(value));
}

function addSize(size: ItemSize, padding: ItemSize): ItemSize {
  return {
    widthMm: size.widthMm + padding.widthMm,
    depthMm: size.depthMm + padding.depthMm,
    heightMm: size.heightMm + padding.heightMm,
  };
}
