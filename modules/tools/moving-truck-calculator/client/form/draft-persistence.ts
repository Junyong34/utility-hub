import {
  commitToolField,
  getDraftKey,
  resetSingleTool,
  type CalculatorSessionState,
  type CalculatorToolId,
} from '../../../../calculator-session/public.ts';

export const TOOL_ID: CalculatorToolId = 'moving-truck-calculator';
const DRAFT_KEY = getDraftKey(TOOL_ID);
const FIELD_NAME = 'inventoryJson';

export interface SessionPort {
  read: () => CalculatorSessionState;
  update: (
    updater: (current: CalculatorSessionState) => CalculatorSessionState,
    expectedGeneration?: number
  ) => { committed: boolean; persisted: boolean };
  subscribe: (listener: (state: CalculatorSessionState) => void) => () => void;
}

interface DraftPersistenceOptions {
  session: SessionPort;
  delayMs: number;
  /** 현재 도구나 전체가 초기화됐다. 번호는 이미 올라가 있다. */
  onReset: () => void;
  onSaved: (persisted: boolean) => void;
}

export interface DraftPersistence {
  load: () => string | null;
  schedule: (serialized: string) => void;
  flush: () => void;
  resetCurrent: () => void;
  /** 초기화할 때마다 올라간다. */
  getEpoch: () => number;
  /** 다른 화면이 저장값을 바꿨는지 확인한다. */
  isStale: () => boolean;
  dispose: () => void;
}

function readSaved(state: CalculatorSessionState): string | null {
  const value = state.drafts[DRAFT_KEY]?.values[FIELD_NAME];
  return typeof value === 'string' ? value : null;
}

/**
 * 현재 도구 초기화는 세션 generation을 올리지 않는다.
 * 대신 값이 빈 초안에 남는 초기화 기록으로 구분한다.
 */
function readResetMark(state: CalculatorSessionState): string | null {
  const entry = state.drafts[DRAFT_KEY];
  return entry?.resetAtSeq !== undefined && readSaved(state) === null
    ? `${entry.resetAtSeq}:${entry.updatedAt}`
    : null;
}

export function createDraftPersistence({
  session,
  delayMs,
  onReset,
  onSaved,
}: DraftPersistenceOptions): DraftPersistence {
  let epoch = 0;
  let generation = 0;
  let resetMark: string | null = null;
  let lastSaved: string | null = null;
  let pending: { serialized: string; epoch: number } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let resetting = false;

  const track = (state: CalculatorSessionState) => {
    generation = state.generation;
    resetMark = readResetMark(state);
    lastSaved = readSaved(state);
  };

  const cancelPending = () => {
    clearTimeout(timer);
    pending = null;
  };

  const flush = () => {
    const job = pending;
    cancelPending();
    if (!job || job.epoch !== epoch) return;
    const result = session.update(
      current =>
        commitToolField(current, {
          toolId: TOOL_ID,
          fieldName: FIELD_NAME,
          value: job.serialized,
        }),
      generation
    );
    if (!result.committed) return;
    lastSaved = job.serialized;
    onSaved(result.persisted);
  };

  const beginReset = () => {
    epoch += 1;
    cancelPending();
  };

  const isReset = (state: CalculatorSessionState) => {
    const mark = readResetMark(state);
    return (
      state.generation !== generation || (mark !== null && mark !== resetMark)
    );
  };

  const unsubscribe = session.subscribe(state => {
    if (resetting || !isReset(state)) return;
    beginReset();
    track(state);
    onReset();
  });

  return {
    load() {
      cancelPending();
      const state = session.read();
      track(state);
      return lastSaved;
    },
    schedule(serialized) {
      cancelPending();
      pending = { serialized, epoch };
      timer = setTimeout(flush, delayMs);
    },
    flush,
    resetCurrent() {
      beginReset();
      resetting = true;
      try {
        session.update(current =>
          resetSingleTool(current, { toolId: TOOL_ID })
        );
      } finally {
        resetting = false;
      }
      track(session.read());
      onReset();
    },
    getEpoch: () => epoch,
    isStale() {
      const state = session.read();
      return isReset(state) || readSaved(state) !== lastSaved;
    },
    dispose() {
      flush();
      unsubscribe();
    },
  };
}
