import { validateSharedFieldValue } from './normalize.ts';
import {
  CALCULATOR_SESSION_VERSION,
  CALCULATOR_TOOL_IDS,
  type CalculatorSessionState,
  type CalculatorToolId,
  type DraftFieldValue,
  type FieldProvenance,
  type SharedFieldEntry,
  type SharedFieldKey,
  type SharedFieldRegistry,
  type SharedFieldValueMap,
  type ToolDraftEntry,
  type ToolFieldMeta,
} from './schema.ts';

const TOOL_ID_SET = new Set<string>(CALCULATOR_TOOL_IDS);
const PROVENANCE_SET = new Set<string>([
  'user-input',
  'user-applied',
  'auto-filled',
  'user-cleared',
  'default',
]);

const SHARED_FIELD_KEYS: readonly SharedFieldKey[] = [
  'purchase.priceWon',
  'purchase.regionCode',
  'purchase.isOver85m2',
  'purchase.acquisitionDate',
  'purchase.registrationDate',
  'purchase.exclusiveAreaM2',
  'loan.newMortgage.annualRate',
  'loan.newMortgage.termMonths',
  'loan.newMortgage.repaymentMethod',
  'loan.desiredAmountWon',
  'loan.dsr.annualIncomeWon',
  'lease.jeonseDepositWon',
  'lease.monthlyDepositWon',
  'lease.monthlyRentWon',
  'lease.regionCode',
  'lease.balanceDate',
  'policyLoan.householdIncomeWon',
  'policyLoan.applicantIncomeWon',
  'policyLoan.netAssetsWon',
  'policyLoan.applicantAge',
  'policyLoan.maritalStatus',
  'policyLoan.childrenCount',
  'subscription.noticeDate',
  'subscription.isHouseholder',
  'tax.contractDate',
  'savings.periodMonths',
  'savings.annualRate',
  'savings.interestType',
  'savings.taxType',
  'savings.customTaxRate',
];

const SHARED_FIELD_KEY_SET = new Set<string>(SHARED_FIELD_KEYS);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isToolId(value: unknown): value is CalculatorToolId {
  return typeof value === 'string' && TOOL_ID_SET.has(value);
}

function isNonNegativeInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isDraftFieldValue(value: unknown): value is DraftFieldValue {
  if (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'boolean'
  ) {
    return true;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value);
  }
  if (Array.isArray(value)) {
    return value.every(
      item => typeof item === 'number' && Number.isFinite(item)
    );
  }
  return false;
}

export function getDraftKey(
  toolId: CalculatorToolId,
  mode = 'default'
): string {
  return `${toolId}:${mode}`;
}

export function createEmptySessionState(
  generation = 0
): CalculatorSessionState {
  return {
    version: CALCULATOR_SESSION_VERSION,
    generation,
    seq: 0,
    shared: {},
    drafts: {},
  };
}

function parseSharedEntry<K extends SharedFieldKey>(
  key: K,
  raw: unknown
): SharedFieldEntry<K> | null {
  if (!isRecord(raw)) return null;
  if (!isToolId(raw.sourceTool) || !isNonNegativeInt(raw.seq)) return null;

  const validatedValue = validateSharedFieldValue(key, raw.value);
  if (validatedValue === null) return null;

  return {
    value: validatedValue,
    sourceTool: raw.sourceTool,
    ...(typeof raw.sourceMode === 'string' && raw.sourceMode.trim() !== ''
      ? { sourceMode: raw.sourceMode }
      : {}),
    seq: raw.seq,
    updatedAt: isNonNegativeInt(raw.updatedAt) ? raw.updatedAt : 0,
  };
}

function parseFieldMeta(raw: unknown): ToolFieldMeta | null {
  if (!isRecord(raw)) return null;
  if (
    typeof raw.provenance !== 'string' ||
    !PROVENANCE_SET.has(raw.provenance)
  ) {
    return null;
  }
  return {
    provenance: raw.provenance as FieldProvenance,
    ...(isToolId(raw.sourceTool) ? { sourceTool: raw.sourceTool } : {}),
    ...(isNonNegativeInt(raw.appliedSeq) ? { appliedSeq: raw.appliedSeq } : {}),
    ...(isNonNegativeInt(raw.dismissedSeq)
      ? { dismissedSeq: raw.dismissedSeq }
      : {}),
  };
}

function parseDraftEntry(raw: unknown): ToolDraftEntry | null {
  if (!isRecord(raw)) return null;
  if (!isToolId(raw.toolId)) return null;
  const mode =
    typeof raw.mode === 'string' && raw.mode.trim() !== ''
      ? raw.mode
      : 'default';

  const values: Record<string, DraftFieldValue> = {};
  if (isRecord(raw.values)) {
    for (const [k, v] of Object.entries(raw.values)) {
      if (isDraftFieldValue(v)) {
        values[k] = Array.isArray(v) ? [...v] : v;
      }
    }
  }

  const fields: Record<string, ToolFieldMeta> = {};
  if (isRecord(raw.fields)) {
    for (const [k, v] of Object.entries(raw.fields)) {
      const meta = parseFieldMeta(v);
      if (meta) {
        fields[k] = meta;
      }
    }
  }

  return {
    toolId: raw.toolId,
    mode,
    values,
    fields,
    ...(isNonNegativeInt(raw.resetAtSeq) ? { resetAtSeq: raw.resetAtSeq } : {}),
    updatedAt: isNonNegativeInt(raw.updatedAt) ? raw.updatedAt : 0,
  };
}

export function parseSessionState(raw: string): CalculatorSessionState | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;
    if (parsed.version !== CALCULATOR_SESSION_VERSION) return null;

    const generation = isNonNegativeInt(parsed.generation)
      ? parsed.generation
      : 0;
    let maxSeq = isNonNegativeInt(parsed.seq) ? parsed.seq : 0;

    const shared: SharedFieldRegistry = {};
    if (isRecord(parsed.shared)) {
      for (const [key, entry] of Object.entries(parsed.shared)) {
        if (!SHARED_FIELD_KEY_SET.has(key)) continue;
        const typedKey = key as SharedFieldKey;
        const valid = parseSharedEntry(typedKey, entry);
        if (valid) {
          (shared as Record<string, SharedFieldEntry>)[typedKey] = valid;
          if (valid.seq > maxSeq) maxSeq = valid.seq;
        }
      }
    }

    const drafts: Record<string, ToolDraftEntry> = {};
    if (isRecord(parsed.drafts)) {
      for (const entry of Object.values(parsed.drafts)) {
        const validDraft = parseDraftEntry(entry);
        if (validDraft) {
          drafts[getDraftKey(validDraft.toolId, validDraft.mode)] = validDraft;
        }
      }
    }

    return {
      version: CALCULATOR_SESSION_VERSION,
      generation,
      seq: maxSeq,
      shared,
      drafts,
    };
  } catch {
    return null;
  }
}

function ensureDraft(
  state: CalculatorSessionState,
  toolId: CalculatorToolId,
  mode: string,
  now: number
): ToolDraftEntry {
  const key = getDraftKey(toolId, mode);
  const existing = state.drafts[key];
  if (existing) {
    return {
      ...existing,
      values: { ...existing.values },
      fields: { ...existing.fields },
      updatedAt: now,
    };
  }
  return {
    toolId,
    mode,
    values: {},
    fields: {},
    updatedAt: now,
  };
}

export interface CommitToolFieldInput<
  K extends SharedFieldKey = SharedFieldKey,
> {
  toolId: CalculatorToolId;
  mode?: string;
  fieldName: string;
  value: DraftFieldValue;
  sharedKey?: K;
  sharedValue?: unknown;
  now?: number;
  expectedGeneration?: number;
}

export function commitToolField<K extends SharedFieldKey = SharedFieldKey>(
  state: CalculatorSessionState,
  input: CommitToolFieldInput<K>
): CalculatorSessionState {
  if (
    input.expectedGeneration !== undefined &&
    input.expectedGeneration !== state.generation
  ) {
    return state;
  }

  const mode = input.mode ?? 'default';
  const now = input.now ?? Date.now();
  const draftKey = getDraftKey(input.toolId, mode);
  const draft = ensureDraft(state, input.toolId, mode, now);

  draft.values[input.fieldName] = Array.isArray(input.value)
    ? [...input.value]
    : input.value;

  const prevMeta = draft.fields[input.fieldName];
  let nextSeq = state.seq;
  let nextShared = state.shared;
  let appliedSeq = prevMeta?.appliedSeq;

  if (input.sharedKey !== undefined) {
    const validatedShared = validateSharedFieldValue(
      input.sharedKey,
      input.sharedValue
    );
    if (validatedShared !== null) {
      nextSeq = state.seq + 1;
      appliedSeq = nextSeq;
      const entry: SharedFieldEntry<K> = {
        value: validatedShared,
        sourceTool: input.toolId,
        ...(mode !== 'default' ? { sourceMode: mode } : {}),
        seq: nextSeq,
        updatedAt: now,
      };
      nextShared = {
        ...state.shared,
        [input.sharedKey]: entry,
      };
    }
  }

  draft.fields[input.fieldName] = {
    provenance: 'user-input',
    sourceTool: input.toolId,
    ...(appliedSeq !== undefined ? { appliedSeq } : {}),
    ...(prevMeta?.dismissedSeq !== undefined
      ? { dismissedSeq: prevMeta.dismissedSeq }
      : {}),
  };

  return {
    ...state,
    seq: nextSeq,
    shared: nextShared,
    drafts: {
      ...state.drafts,
      [draftKey]: draft,
    },
  };
}

export interface ClearToolFieldInput<
  K extends SharedFieldKey = SharedFieldKey,
> {
  toolId: CalculatorToolId;
  mode?: string;
  fieldName: string;
  emptyValue: DraftFieldValue;
  sharedKey?: K;
  now?: number;
  expectedGeneration?: number;
}

export function clearToolField<K extends SharedFieldKey = SharedFieldKey>(
  state: CalculatorSessionState,
  input: ClearToolFieldInput<K>
): CalculatorSessionState {
  if (
    input.expectedGeneration !== undefined &&
    input.expectedGeneration !== state.generation
  ) {
    return state;
  }

  const mode = input.mode ?? 'default';
  const now = input.now ?? Date.now();
  const draftKey = getDraftKey(input.toolId, mode);
  const draft = ensureDraft(state, input.toolId, mode, now);
  const prevMeta = draft.fields[input.fieldName];

  draft.values[input.fieldName] = Array.isArray(input.emptyValue)
    ? [...input.emptyValue]
    : input.emptyValue;

  let nextShared = state.shared;
  if (input.sharedKey !== undefined) {
    const currentShared = state.shared[input.sharedKey];
    if (
      currentShared &&
      currentShared.sourceTool === input.toolId &&
      prevMeta?.appliedSeq === currentShared.seq
    ) {
      nextShared = { ...state.shared };
      delete nextShared[input.sharedKey];
    }
  }

  draft.fields[input.fieldName] = {
    provenance: 'user-cleared',
    sourceTool: input.toolId,
    ...(prevMeta?.dismissedSeq !== undefined
      ? { dismissedSeq: prevMeta.dismissedSeq }
      : {}),
  };

  return {
    ...state,
    shared: nextShared,
    drafts: {
      ...state.drafts,
      [draftKey]: draft,
    },
  };
}

export interface RecordAutoFilledFieldInput {
  toolId: CalculatorToolId;
  mode?: string;
  fieldName: string;
  value: DraftFieldValue;
  sourceTool: CalculatorToolId;
  appliedSeq: number;
  now?: number;
  expectedGeneration?: number;
}

export function recordAutoFilledField(
  state: CalculatorSessionState,
  input: RecordAutoFilledFieldInput
): CalculatorSessionState {
  if (
    input.expectedGeneration !== undefined &&
    input.expectedGeneration !== state.generation
  ) {
    return state;
  }

  const mode = input.mode ?? 'default';
  const now = input.now ?? Date.now();
  const draftKey = getDraftKey(input.toolId, mode);
  const draft = ensureDraft(state, input.toolId, mode, now);

  draft.values[input.fieldName] = Array.isArray(input.value)
    ? [...input.value]
    : input.value;
  draft.fields[input.fieldName] = {
    provenance: 'auto-filled',
    sourceTool: input.sourceTool,
    appliedSeq: input.appliedSeq,
  };

  return {
    ...state,
    drafts: {
      ...state.drafts,
      [draftKey]: draft,
    },
  };
}

export interface ApplySuggestedFieldInput {
  toolId: CalculatorToolId;
  mode?: string;
  fieldName: string;
  value: DraftFieldValue;
  sourceTool: CalculatorToolId;
  appliedSeq: number;
  now?: number;
  expectedGeneration?: number;
}

export function applySuggestedField(
  state: CalculatorSessionState,
  input: ApplySuggestedFieldInput
): CalculatorSessionState {
  if (
    input.expectedGeneration !== undefined &&
    input.expectedGeneration !== state.generation
  ) {
    return state;
  }

  const mode = input.mode ?? 'default';
  const now = input.now ?? Date.now();
  const draftKey = getDraftKey(input.toolId, mode);
  const draft = ensureDraft(state, input.toolId, mode, now);

  draft.values[input.fieldName] = Array.isArray(input.value)
    ? [...input.value]
    : input.value;
  draft.fields[input.fieldName] = {
    provenance: 'user-applied',
    sourceTool: input.sourceTool,
    appliedSeq: input.appliedSeq,
  };

  return {
    ...state,
    drafts: {
      ...state.drafts,
      [draftKey]: draft,
    },
  };
}

export interface DismissSuggestionInput {
  toolId: CalculatorToolId;
  mode?: string;
  fieldName: string;
  dismissedSeq: number;
  now?: number;
  expectedGeneration?: number;
}

export function dismissSuggestion(
  state: CalculatorSessionState,
  input: DismissSuggestionInput
): CalculatorSessionState {
  if (
    input.expectedGeneration !== undefined &&
    input.expectedGeneration !== state.generation
  ) {
    return state;
  }

  const mode = input.mode ?? 'default';
  const now = input.now ?? Date.now();
  const draftKey = getDraftKey(input.toolId, mode);
  const draft = ensureDraft(state, input.toolId, mode, now);
  const prevMeta = draft.fields[input.fieldName];

  draft.fields[input.fieldName] = {
    provenance: prevMeta?.provenance ?? 'default',
    ...(prevMeta?.sourceTool ? { sourceTool: prevMeta.sourceTool } : {}),
    ...(prevMeta?.appliedSeq !== undefined
      ? { appliedSeq: prevMeta.appliedSeq }
      : {}),
    dismissedSeq: input.dismissedSeq,
  };

  return {
    ...state,
    drafts: {
      ...state.drafts,
      [draftKey]: draft,
    },
  };
}

export interface ResetSingleToolInput {
  toolId: CalculatorToolId;
  modes?: readonly string[];
  now?: number;
  expectedGeneration?: number;
}

export function resetSingleTool(
  state: CalculatorSessionState,
  input: ResetSingleToolInput
): CalculatorSessionState {
  if (
    input.expectedGeneration !== undefined &&
    input.expectedGeneration !== state.generation
  ) {
    return state;
  }

  const now = input.now ?? Date.now();
  const modes =
    input.modes && input.modes.length > 0 ? input.modes : ['default'];
  const nextDrafts = { ...state.drafts };

  for (const existingKey of Object.keys(nextDrafts)) {
    if (existingKey.startsWith(`${input.toolId}:`)) {
      delete nextDrafts[existingKey];
    }
  }

  for (const mode of modes) {
    const key = getDraftKey(input.toolId, mode);
    nextDrafts[key] = {
      toolId: input.toolId,
      mode,
      values: {},
      fields: {},
      resetAtSeq: state.seq,
      updatedAt: now,
    };
  }

  return {
    ...state,
    drafts: nextDrafts,
  };
}

export function resetAllTools(
  state: CalculatorSessionState
): CalculatorSessionState {
  return createEmptySessionState(state.generation + 1);
}

export type FieldConnectionPolicy = 'auto' | 'suggest' | 'exclude';

export interface ResolveFieldHydrationOptions<
  K extends SharedFieldKey = SharedFieldKey,
> {
  toolId: CalculatorToolId;
  mode?: string;
  fieldName: string;
  sharedKey?: K;
  policy: FieldConnectionPolicy;
  currentValue?: DraftFieldValue;
  isCompatible?: boolean;
}

export interface FieldSuggestion<K extends SharedFieldKey = SharedFieldKey> {
  sharedKey: K;
  value: SharedFieldValueMap[K];
  sourceTool: CalculatorToolId;
  seq: number;
  reason: 'newer-shared' | 'suggest-policy' | 'after-reset';
}

export interface FieldHydrationResolution<
  K extends SharedFieldKey = SharedFieldKey,
> {
  action: 'keep-draft' | 'auto-fill' | 'suggest' | 'default';
  draftValue?: DraftFieldValue;
  draftProvenance?: FieldProvenance;
  draftSourceTool?: CalculatorToolId;
  sharedEntry?: SharedFieldEntry<K>;
  suggestion: FieldSuggestion<K> | null;
}

function valuesDiffer(a: unknown, b: unknown): boolean {
  if (a === b) return false;
  if (typeof a === 'number' && typeof b === 'string') {
    return String(a) !== b;
  }
  if (typeof a === 'string' && typeof b === 'number') {
    return a !== String(b);
  }
  return true;
}

export function resolveFieldHydration<
  K extends SharedFieldKey = SharedFieldKey,
>(
  state: CalculatorSessionState,
  options: ResolveFieldHydrationOptions<K>
): FieldHydrationResolution<K> {
  const mode = options.mode ?? 'default';
  const draft = state.drafts[getDraftKey(options.toolId, mode)];
  const meta = draft?.fields[options.fieldName];
  const hasDraftValue =
    draft !== undefined &&
    Object.prototype.hasOwnProperty.call(draft.values, options.fieldName);

  const sharedEntry =
    options.sharedKey !== undefined
      ? (state.shared[options.sharedKey] as SharedFieldEntry<K> | undefined)
      : undefined;

  const isCompatible = options.isCompatible !== false;
  const canConsiderShared =
    options.policy !== 'exclude' &&
    options.sharedKey !== undefined &&
    sharedEntry !== undefined &&
    isCompatible;

  const isProtectedDraft =
    meta !== undefined &&
    (meta.provenance === 'user-input' ||
      meta.provenance === 'user-applied' ||
      meta.provenance === 'user-cleared');

  if (
    isProtectedDraft ||
    (meta?.provenance === 'auto-filled' && hasDraftValue)
  ) {
    const activeValue = hasDraftValue
      ? draft.values[options.fieldName]
      : options.currentValue;

    let suggestion: FieldSuggestion<K> | null = null;
    if (
      canConsiderShared &&
      options.sharedKey !== undefined &&
      sharedEntry.sourceTool !== options.toolId &&
      sharedEntry.seq > (meta.appliedSeq ?? 0) &&
      meta.dismissedSeq !== sharedEntry.seq &&
      (meta.provenance === 'user-cleared' ||
        valuesDiffer(activeValue, sharedEntry.value))
    ) {
      suggestion = {
        sharedKey: options.sharedKey,
        value: sharedEntry.value,
        sourceTool: sharedEntry.sourceTool,
        seq: sharedEntry.seq,
        reason: 'newer-shared',
      };
    }

    return {
      action: 'keep-draft',
      ...(hasDraftValue ? { draftValue: draft.values[options.fieldName] } : {}),
      draftProvenance: meta.provenance,
      ...(meta.sourceTool ? { draftSourceTool: meta.sourceTool } : {}),
      suggestion,
    };
  }

  if (canConsiderShared && options.sharedKey !== undefined) {
    const isSuppressed = meta?.dismissedSeq === sharedEntry.seq;
    const isAfterReset =
      draft?.resetAtSeq !== undefined && sharedEntry.seq <= draft.resetAtSeq;

    if (options.policy === 'auto' && !isAfterReset) {
      return {
        action: 'auto-fill',
        sharedEntry,
        suggestion: null,
      };
    }

    if (!isSuppressed) {
      return {
        action: 'suggest',
        sharedEntry,
        suggestion: {
          sharedKey: options.sharedKey,
          value: sharedEntry.value,
          sourceTool: sharedEntry.sourceTool,
          seq: sharedEntry.seq,
          reason: isAfterReset ? 'after-reset' : 'suggest-policy',
        },
      };
    }
  }

  return {
    action: 'default',
    suggestion: null,
  };
}

export interface ResolvePurchasePairHydrationOptions {
  toolId: CalculatorToolId;
  mode?: string;
  priceFieldName: string;
  regionFieldName: string;
  priceCurrentValue?: DraftFieldValue;
  regionCurrentValue?: DraftFieldValue;
  pricePolicy?: FieldConnectionPolicy;
  regionPolicy?: FieldConnectionPolicy;
  priceIsCompatible?: boolean;
  regionIsCompatible?: boolean;
}

export interface PurchasePairHydrationResolution {
  price: FieldHydrationResolution<'purchase.priceWon'>;
  region: FieldHydrationResolution<'purchase.regionCode'>;
}

function hasProtectedSharedConflict<K extends SharedFieldKey>(
  state: CalculatorSessionState,
  toolId: CalculatorToolId,
  mode: string,
  fieldName: string,
  sharedKey: K,
  currentValue?: DraftFieldValue
): boolean {
  const draft = state.drafts[getDraftKey(toolId, mode)];
  const meta = draft?.fields[fieldName];
  if (
    meta === undefined ||
    (meta.provenance !== 'user-input' &&
      meta.provenance !== 'user-applied' &&
      meta.provenance !== 'user-cleared')
  ) {
    return false;
  }

  const sharedEntry = state.shared[sharedKey];
  if (!sharedEntry || sharedEntry.sourceTool === toolId) {
    return false;
  }
  if (sharedEntry.seq <= (meta.appliedSeq ?? 0)) {
    return false;
  }

  const hasDraftValue =
    draft !== undefined &&
    Object.prototype.hasOwnProperty.call(draft.values, fieldName);
  const activeValue = hasDraftValue ? draft.values[fieldName] : currentValue;

  return (
    meta.provenance === 'user-cleared' ||
    valuesDiffer(activeValue, sharedEntry.value)
  );
}

function demoteAutoFillToSuggest<K extends SharedFieldKey>(
  state: CalculatorSessionState,
  toolId: CalculatorToolId,
  mode: string,
  fieldName: string,
  sharedKey: K,
  resolution: FieldHydrationResolution<K>
): FieldHydrationResolution<K> {
  if (resolution.action !== 'auto-fill' || !resolution.sharedEntry) {
    return resolution;
  }

  const draft = state.drafts[getDraftKey(toolId, mode)];
  const meta = draft?.fields[fieldName];
  if (meta?.dismissedSeq === resolution.sharedEntry.seq) {
    return {
      action: 'default',
      suggestion: null,
    };
  }

  return {
    action: 'suggest',
    sharedEntry: resolution.sharedEntry,
    suggestion: {
      sharedKey,
      value: resolution.sharedEntry.value,
      sourceTool: resolution.sharedEntry.sourceTool,
      seq: resolution.sharedEntry.seq,
      reason: 'newer-shared',
    },
  };
}

export function resolvePurchasePairHydration(
  state: CalculatorSessionState,
  options: ResolvePurchasePairHydrationOptions
): PurchasePairHydrationResolution {
  const mode = options.mode ?? 'default';

  let price = resolveFieldHydration(state, {
    toolId: options.toolId,
    mode,
    fieldName: options.priceFieldName,
    sharedKey: 'purchase.priceWon',
    policy: options.pricePolicy ?? 'auto',
    currentValue: options.priceCurrentValue,
    isCompatible: options.priceIsCompatible,
  });

  let region = resolveFieldHydration(state, {
    toolId: options.toolId,
    mode,
    fieldName: options.regionFieldName,
    sharedKey: 'purchase.regionCode',
    policy: options.regionPolicy ?? 'auto',
    currentValue: options.regionCurrentValue,
    isCompatible: options.regionIsCompatible,
  });

  const priceHasConflict = hasProtectedSharedConflict(
    state,
    options.toolId,
    mode,
    options.priceFieldName,
    'purchase.priceWon',
    options.priceCurrentValue
  );
  const regionHasConflict = hasProtectedSharedConflict(
    state,
    options.toolId,
    mode,
    options.regionFieldName,
    'purchase.regionCode',
    options.regionCurrentValue
  );

  if (regionHasConflict && price.action === 'auto-fill') {
    price = demoteAutoFillToSuggest(
      state,
      options.toolId,
      mode,
      options.priceFieldName,
      'purchase.priceWon',
      price
    );
  }

  if (priceHasConflict && region.action === 'auto-fill') {
    region = demoteAutoFillToSuggest(
      state,
      options.toolId,
      mode,
      options.regionFieldName,
      'purchase.regionCode',
      region
    );
  }

  return { price, region };
}
