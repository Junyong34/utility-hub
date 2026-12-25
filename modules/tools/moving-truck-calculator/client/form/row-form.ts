import { getDefaultParts } from '../../domain/inventory.ts';
import {
  MAX_NAME_LENGTH,
  MAX_ROW_QUANTITY,
  MAX_SIDE_MM,
  MAX_WEIGHT_GRAMS,
  MIN_ROW_QUANTITY,
} from '../../domain/limits.ts';
import type { ItemSizePreset } from '../../domain/size-presets.ts';
import type {
  InventoryRow,
  ItemPart,
  ItemSize,
  ItemVariant,
  Orientation,
  SpaceId,
  TopLoad,
} from '../../domain/types.ts';
import { DEFAULT_ORIENTATIONS } from './draft-editing.ts';
import {
  convertLengthText,
  formatLengthInput,
  formatWeightInput,
  parseLength,
  parseQuantity,
  parseWeight,
  type LengthUnit,
  type Parsed,
  type ParseFailure,
} from './units.ts';

/** 확정하기 전의 글자. 저장하거나 계산에 쓰지 않는다. */
export interface PieceForm {
  width: string;
  depth: string;
  height: string;
  sizeBasis: 'body' | 'packed';
  padWidth: string;
  padDepth: string;
  padHeight: string;
  weight: string;
  topLoadKind: TopLoad['kind'];
  topLoad: string;
  orientations: Orientation[];
  /** `orientations` 중 사용자가 아직 확인하지 않은 추정 자세. */
  estimatedOrientations: Orientation[];
}

export interface PartForm extends PieceForm {
  id: string;
  label: string;
  quantity: string;
}

export interface RowForm {
  id: string;
  kind: InventoryRow['kind'];
  itemId: string | null;
  variantId: string | null;
  unit: LengthUnit;
  name: string;
  spaceId: SpaceId;
  quantity: string;
  separateTransport: boolean;
  disposalPlanned: boolean;
  piece: PieceForm;
  parts: PartForm[] | null;
}

export type FormErrors = Record<string, string>;
export type ParsedRow =
  | { ok: true; row: InventoryRow }
  | { ok: false; errors: FormErrors };

type PieceValues = Pick<
  ItemPart,
  | 'size'
  | 'sizeBasis'
  | 'paddingMm'
  | 'weightGrams'
  | 'topLoad'
  | 'orientations'
  | 'estimatedOrientations'
>;

/** 박스에 넣을 물건. */
export const BOX_NAMES = [
  '옷 박스',
  '책 박스',
  '주방 박스',
  '이불 박스',
  '기타 박스',
];

const LENGTH_FIELDS = [
  'width',
  'depth',
  'height',
  'padWidth',
  'padDepth',
  'padHeight',
] as const;

function createPieceForm(values: PieceValues, unit: LengthUnit): PieceForm {
  const length = (mm: number) => (mm > 0 ? formatLengthInput(mm, unit) : '');
  const padding = (mm: number | undefined) =>
    mm === undefined ? '' : formatLengthInput(mm, unit);
  return {
    width: length(values.size.widthMm),
    depth: length(values.size.depthMm),
    height: length(values.size.heightMm),
    sizeBasis: values.sizeBasis,
    padWidth: padding(values.paddingMm?.widthMm),
    padDepth: padding(values.paddingMm?.depthMm),
    padHeight: padding(values.paddingMm?.heightMm),
    weight: formatWeightInput(values.weightGrams),
    topLoadKind: values.topLoad.kind,
    topLoad:
      values.topLoad.kind === 'max'
        ? formatWeightInput(values.topLoad.grams)
        : '',
    orientations: values.orientations,
    estimatedOrientations: values.estimatedOrientations ?? [],
  };
}

export function createPartForm(part: ItemPart, unit: LengthUnit): PartForm {
  return {
    ...createPieceForm(part, unit),
    id: part.id,
    label: part.label,
    quantity: String(part.quantity),
  };
}

export function createRowForm(
  row: InventoryRow,
  unit: LengthUnit = 'cm'
): RowForm {
  return {
    id: row.id,
    kind: row.kind,
    itemId: row.itemId,
    variantId: row.variantId,
    unit,
    name: row.name,
    spaceId: row.spaceId,
    quantity: String(row.quantity),
    separateTransport: row.separateTransport,
    disposalPlanned: Boolean(row.disposalPlanned) && !row.separateTransport,
    piece: createPieceForm(row, unit),
    parts: row.parts?.map(part => createPartForm(part, unit)) ?? null,
  };
}

export function patchPiece(form: RowForm, patch: Partial<PieceForm>): RowForm {
  return { ...form, piece: { ...form.piece, ...patch } };
}

export function patchPart(
  form: RowForm,
  index: number,
  patch: Partial<PartForm>
): RowForm {
  return {
    ...form,
    parts:
      form.parts?.map((part, current) =>
        current === index ? { ...part, ...patch } : part
      ) ?? null,
  };
}

/**
 * 한 통씩 나눠 옮기는 짐의 통 크기와 통 수를 고친다. 계산은 통으로 하므로
 * 목록에 보이는 전체 크기도 함께 맞춘다.
 */
export function patchModule(
  form: RowForm,
  patch: Partial<Pick<PartForm, 'width' | 'depth' | 'height' | 'quantity'>>
): RowForm {
  const next = patchPart(form, 0, patch);
  const part = next.parts?.[0];
  if (!part) return form;
  const width = parseLength(part.width, form.unit);
  const count = parseQuantity(part.quantity, {
    min: MIN_ROW_QUANTITY,
    max: MAX_ROW_QUANTITY,
  });
  return patchPiece(next, {
    width:
      width.ok && count.ok
        ? formatLengthInput(width.value * count.value, form.unit)
        : part.width,
    depth: part.depth,
    height: part.height,
  });
}

export function addPart(form: RowForm, id: string): RowForm {
  const part = createPartForm(
    {
      id,
      label: '',
      size: { widthMm: 0, depthMm: 0, heightMm: 0 },
      sizeBasis: 'packed',
      paddingMm: null,
      quantity: 1,
      weightGrams: null,
      topLoad: { kind: 'unspecified' },
      orientations: DEFAULT_ORIENTATIONS,
    },
    form.unit
  );
  return { ...form, parts: [...(form.parts ?? []), part] };
}

export function removePart(form: RowForm, index: number): RowForm {
  const parts = form.parts?.filter((_, current) => current !== index) ?? [];
  return { ...form, parts: parts.length > 0 ? parts : null };
}

/** 다른 규격의 무게와 조건을 이어 쓰지 않도록 규격과 함께 비운다. */
export function selectVariant(form: RowForm, variant: ItemVariant): RowForm {
  return {
    ...form,
    variantId: variant.id,
    piece: createPieceForm(
      {
        size: variant.size,
        sizeBasis: variant.sizeBasis,
        paddingMm: null,
        weightGrams: null,
        topLoad: { kind: 'unspecified' },
        orientations: variant.orientations,
        estimatedOrientations: variant.estimatedOrientations,
      },
      form.unit
    ),
    parts:
      getDefaultParts(variant)?.map(part => createPartForm(part, form.unit)) ??
      null,
  };
}

/** 흔한 참고 크기를 적용한다. 제조사 확인 규격 연결은 끊고 기존 자세·무게·수량은 유지한다. */
export function applySizePreset(
  form: RowForm,
  preset: ItemSizePreset
): RowForm {
  const length = (mm: number) => formatLengthInput(mm, form.unit);
  return {
    ...form,
    variantId: null,
    piece: {
      ...form.piece,
      width: length(preset.size.widthMm),
      depth: length(preset.size.depthMm),
      height: length(preset.size.heightMm),
      sizeBasis: 'body',
      padWidth: '',
      padDepth: '',
      padHeight: '',
    },
  };
}

/** 현재 입력한 세 변이 참고 크기 프리셋과 정확히 일치하면 해당 프리셋 ID를 돌려준다. */
export function getMatchingPresetId(
  form: RowForm,
  presets: readonly ItemSizePreset[]
): string | null {
  const matches = (text: string, mm: number) => {
    const parsed = parseLength(text, form.unit);
    return parsed.ok && parsed.value === mm;
  };
  return (
    presets.find(
      preset =>
        matches(form.piece.width, preset.size.widthMm) &&
        matches(form.piece.depth, preset.size.depthMm) &&
        matches(form.piece.height, preset.size.heightMm)
    )?.id ?? null
  );
}

export function changeFormUnit(form: RowForm, unit: LengthUnit): RowForm {
  const convert = <T extends PieceForm>(piece: T): T => ({
    ...piece,
    ...Object.fromEntries(
      LENGTH_FIELDS.map(field => [
        field,
        convertLengthText(piece[field], form.unit, unit),
      ])
    ),
  });
  return {
    ...form,
    unit,
    piece: convert(form.piece),
    parts: form.parts?.map(convert) ?? null,
  };
}

// ---- 운반 자세 ----

export type Face = 'upright' | 'back' | 'side';
export type Poses = Pick<PieceForm, 'orientations' | 'estimatedOrientations'>;

const FACES: Record<Face, readonly [Orientation, Orientation]> = {
  upright: ['wdh', 'dwh'],
  back: ['whd', 'hwd'],
  side: ['dhw', 'hdw'],
};
const ORIENTATION_ORDER = Object.values(FACES).flat();

function sortOrientations(orientations: Iterable<Orientation>): Orientation[] {
  const allowed = new Set(orientations);
  return ORIENTATION_ORDER.filter(orientation => allowed.has(orientation));
}

export function getAllowedFaces(
  orientations: Orientation[]
): Record<Face | 'turn', boolean> {
  const allows = (face: Face) =>
    FACES[face].some(orientation => orientations.includes(orientation));
  return {
    upright: allows('upright'),
    back: allows('back'),
    side: allows('side'),
    turn: Object.values(FACES).some(pair =>
      pair.every(orientation => orientations.includes(orientation))
    ),
  };
}

/** 켜 둔 채 남은 면만 추정으로 둔다. 사용자가 새로 켠 면은 확인한 자세다. */
function changePoses(before: Poses, changed: Iterable<Orientation>): Poses {
  const orientations = sortOrientations(changed);
  const estimated = Object.values(FACES)
    .filter(pair =>
      pair.some(orientation =>
        before.estimatedOrientations.includes(orientation)
      )
    )
    .flat();
  return {
    orientations,
    estimatedOrientations: orientations.filter(orientation =>
      estimated.includes(orientation)
    ),
  };
}

export function setFaceAllowed(
  poses: Poses,
  face: Face,
  allowed: boolean
): Poses {
  const { orientations } = poses;
  const { turn } = getAllowedFaces(orientations);
  const others = orientations.filter(
    orientation => !FACES[face].includes(orientation)
  );
  if (!allowed) return changePoses(poses, others);
  // 모두 끈 뒤 다시 켤 때는 기본처럼 바닥 회전도 허용한다.
  const pair =
    turn || orientations.length === 0 ? FACES[face] : [FACES[face][0]];
  return changePoses(poses, [...others, ...pair]);
}

export function setTurnAllowed(poses: Poses, allowed: boolean): Poses {
  return changePoses(
    poses,
    Object.values(FACES).flatMap(pair => {
      const present = pair.filter(orientation =>
        poses.orientations.includes(orientation)
      );
      if (present.length === 0) return [];
      return allowed ? pair : [present[0]];
    })
  );
}

// ---- 확정 ----

const MAX_LENGTH_TEXT = `${(MAX_SIDE_MM / 10).toLocaleString('ko-KR')}cm`;
const WEIGHT_RANGE_MESSAGE = `0보다 크고 ${(MAX_WEIGHT_GRAMS / 1000).toLocaleString('ko-KR')}kg 이하여야 해요.`;

const LENGTH_MESSAGES: Record<ParseFailure, string> = {
  required: '크기를 입력해 주세요.',
  'invalid-number': 'cm는 소수 첫째 자리, mm는 정수로 입력해 주세요.',
  'out-of-range': `0.1cm(1mm)부터 ${MAX_LENGTH_TEXT}까지 입력할 수 있어요.`,
};
const PADDING_MESSAGES: Record<ParseFailure, string> = {
  required: '세 방향을 모두 입력하거나 모두 비워 주세요.',
  'invalid-number': LENGTH_MESSAGES['invalid-number'],
  'out-of-range': `0부터 ${MAX_LENGTH_TEXT}까지 입력할 수 있어요.`,
};
const WEIGHT_MESSAGES: Record<ParseFailure, string> = {
  required: '무게를 입력해 주세요.',
  'invalid-number': 'kg 숫자를 소수 셋째 자리까지 입력해 주세요.',
  'out-of-range': `${WEIGHT_RANGE_MESSAGE} 모르면 비워 두세요.`,
};
const QUANTITY_MESSAGE = `수량은 ${MIN_ROW_QUANTITY}~${MAX_ROW_QUANTITY}개의 정수로 입력해 주세요.`;

interface Collector {
  errors: FormErrors;
  /** 오류를 남기고 임시값으로 계속 읽는다. 오류가 있으면 결과는 버린다. */
  read: <T>(
    key: string,
    parsed: Parsed<T>,
    messages: Record<ParseFailure, string>,
    fallback: T
  ) => T;
  name: (key: string, text: string) => string;
  quantity: (text: string, key: string) => number;
}

function createCollector(): Collector {
  const errors: FormErrors = {};
  const read: Collector['read'] = (key, parsed, messages, fallback) => {
    if (parsed.ok) return parsed.value;
    errors[key] = messages[parsed.reason];
    return fallback;
  };
  return {
    errors,
    read,
    name(key, text) {
      const name = text.trim();
      if (name === '' || [...name].length > MAX_NAME_LENGTH)
        errors[key] = `이름을 1~${MAX_NAME_LENGTH}자로 입력해 주세요.`;
      return name;
    },
    quantity(text, key) {
      const parsed = parseQuantity(text, {
        min: MIN_ROW_QUANTITY,
        max: MAX_ROW_QUANTITY,
      });
      if (parsed.ok) return parsed.value;
      errors[key] = QUANTITY_MESSAGE;
      return MIN_ROW_QUANTITY;
    },
  };
}

function parsePiece(
  piece: PieceForm,
  unit: LengthUnit,
  prefix: string,
  collector: Collector,
  sizeOptional: boolean
): PieceValues {
  const length = (field: 'width' | 'depth' | 'height') =>
    sizeOptional && piece[field].trim() === ''
      ? 0
      : collector.read(
          prefix + field,
          parseLength(piece[field], unit),
          LENGTH_MESSAGES,
          0
        );
  const size: ItemSize = {
    widthMm: length('width'),
    depthMm: length('depth'),
    heightMm: length('height'),
  };

  const hasPadding =
    piece.sizeBasis === 'body' &&
    [piece.padWidth, piece.padDepth, piece.padHeight].some(
      text => text.trim() !== ''
    );
  const padding = (field: 'padWidth' | 'padDepth' | 'padHeight') =>
    collector.read(
      prefix + field,
      parseLength(piece[field], unit, 0),
      PADDING_MESSAGES,
      0
    );
  const paddingMm = hasPadding
    ? {
        widthMm: padding('padWidth'),
        depthMm: padding('padDepth'),
        heightMm: padding('padHeight'),
      }
    : null;

  const weightGrams = collector.read(
    `${prefix}weight`,
    parseWeight(piece.weight),
    WEIGHT_MESSAGES,
    null
  );
  const topLoad = parseTopLoad(piece, prefix, collector);
  if (piece.orientations.length === 0)
    collector.errors[`${prefix}orientations`] =
      '옮길 수 있는 자세를 하나 이상 골라 주세요.';

  return {
    size,
    sizeBasis: piece.sizeBasis,
    paddingMm,
    weightGrams,
    topLoad,
    orientations: piece.orientations,
    ...(piece.estimatedOrientations.length > 0
      ? { estimatedOrientations: piece.estimatedOrientations }
      : {}),
  };
}

function parseTopLoad(
  piece: PieceForm,
  prefix: string,
  collector: Collector
): TopLoad {
  if (piece.topLoadKind !== 'max') return { kind: piece.topLoadKind };
  const parsed = parseWeight(piece.topLoad);
  const grams = collector.read(
    `${prefix}topLoad`,
    parsed.ok && parsed.value === null
      ? { ok: false, reason: 'required' }
      : parsed,
    {
      ...WEIGHT_MESSAGES,
      'out-of-range': WEIGHT_RANGE_MESSAGE,
    },
    null
  );
  return { kind: 'max', grams: grams ?? 0 };
}

/** 크기나 기준이 다르면 대표 규격의 무게와 추정값을 쓰지 않는다. */
export function getMatchingVariantId(
  form: RowForm,
  variants: ItemVariant[]
): string | null {
  const variant = variants.find(({ id }) => id === form.variantId);
  if (!variant || variant.sizeBasis !== form.piece.sizeBasis) return null;
  const matches = (text: string, mm: number) => {
    const parsed = parseLength(text, form.unit);
    return parsed.ok && parsed.value === mm;
  };
  return matches(form.piece.width, variant.size.widthMm) &&
    matches(form.piece.depth, variant.size.depthMm) &&
    matches(form.piece.height, variant.size.heightMm)
    ? variant.id
    : null;
}

export function hasDiscardedFieldsOnDefer(form: RowForm): boolean {
  const { piece } = form;
  return (
    piece.width.trim() !== '' ||
    piece.depth.trim() !== '' ||
    piece.height.trim() !== '' ||
    piece.padWidth.trim() !== '' ||
    piece.padDepth.trim() !== '' ||
    piece.padHeight.trim() !== '' ||
    piece.weight.trim() !== '' ||
    piece.topLoadKind !== 'unspecified' ||
    piece.topLoad.trim() !== '' ||
    piece.sizeBasis === 'packed' ||
    form.separateTransport ||
    form.disposalPlanned ||
    form.parts !== null
  );
}

export function parseDeferForm(
  form: RowForm
):
  | { ok: true; name: string; quantity: number }
  | { ok: false; errors: FormErrors } {
  const collector = createCollector();
  const name = collector.name('name', form.name);
  const quantity = collector.quantity(form.quantity, 'quantity');
  if (Object.keys(collector.errors).length > 0) {
    return { ok: false, errors: collector.errors };
  }
  return { ok: true, name, quantity };
}

export function parseRowForm(
  form: RowForm,
  variants: ItemVariant[]
): ParsedRow {
  const collector = createCollector();
  const name = collector.name('name', form.name);
  const quantity = collector.quantity(form.quantity, 'quantity');
  const piece = parsePiece(
    form.piece,
    form.unit,
    '',
    collector,
    form.separateTransport
  );
  const parts =
    form.parts?.map((part, index) => {
      const prefix = `parts.${index}.`;
      return {
        id: part.id,
        label: collector.name(`${prefix}label`, part.label),
        ...parsePiece(part, form.unit, prefix, collector, false),
        quantity: collector.quantity(part.quantity, `${prefix}quantity`),
      };
    }) ?? null;

  if (Object.keys(collector.errors).length > 0)
    return { ok: false, errors: collector.errors };

  return {
    ok: true,
    row: {
      id: form.id,
      kind: form.kind,
      spaceId: form.spaceId,
      itemId: form.itemId,
      variantId: getMatchingVariantId(form, variants),
      name,
      ...piece,
      quantity,
      separateTransport: form.separateTransport,
      ...(form.disposalPlanned && !form.separateTransport
        ? { disposalPlanned: true }
        : {}),
      parts,
    },
  };
}
