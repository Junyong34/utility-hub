'use client';

import { clearAllHandoffs } from '../../../shared/client/session-handoff.ts';
import {
  CALCULATOR_SESSION_STORAGE_KEY,
  LEGACY_DRAFT_STORAGE_KEYS,
  createEmptySessionState,
  parseSessionState,
  resetAllTools,
  type CalculatorSessionState,
} from '../public.ts';

type SessionListener = (state: CalculatorSessionState) => void;

let memoryState: CalculatorSessionState = createEmptySessionState(0);
let storageDegraded = false;
const listeners = new Set<SessionListener>();

function getSessionStorage(): Storage | null {
  if (typeof window === 'undefined') return null;

  try {
    return window.sessionStorage;
  } catch {
    storageDegraded = true;
    return null;
  }
}

function notifyListeners(state: CalculatorSessionState): void {
  for (const listener of listeners) {
    listener(state);
  }
}

export function isCalculatorSessionStorageDegraded(): boolean {
  return storageDegraded;
}

export function subscribeCalculatorSession(
  listener: SessionListener
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function readCalculatorSession(): CalculatorSessionState {
  if (storageDegraded) {
    return memoryState;
  }

  const storage = getSessionStorage();
  if (!storage) {
    return memoryState;
  }

  try {
    const raw = storage.getItem(CALCULATOR_SESSION_STORAGE_KEY);
    if (raw === null) {
      return memoryState;
    }

    const parsed = parseSessionState(raw);
    if (!parsed) {
      try {
        storage.removeItem(CALCULATOR_SESSION_STORAGE_KEY);
      } catch {
        // 손상된 항목 제거 실패 시 메모리 기본 상태로 폴백한다.
      }
      memoryState = createEmptySessionState(memoryState.generation);
      return memoryState;
    }

    memoryState = parsed;
    return parsed;
  } catch {
    storageDegraded = true;
    return memoryState;
  }
}

export function getCalculatorSessionGeneration(): number {
  return readCalculatorSession().generation;
}

export function writeCalculatorSession(next: CalculatorSessionState): boolean {
  memoryState = next;
  const storage = getSessionStorage();
  if (!storage) {
    notifyListeners(next);
    return false;
  }

  try {
    storage.setItem(CALCULATOR_SESSION_STORAGE_KEY, JSON.stringify(next));
    storageDegraded = false;
    notifyListeners(next);
    return true;
  } catch {
    storageDegraded = true;
    notifyListeners(next);
    return false;
  }
}

export interface UpdateSessionResult {
  state: CalculatorSessionState;
  committed: boolean;
  persisted: boolean;
}

export function updateCalculatorSession(
  updater: (current: CalculatorSessionState) => CalculatorSessionState,
  expectedGeneration?: number
): UpdateSessionResult {
  const current = readCalculatorSession();
  if (
    expectedGeneration !== undefined &&
    expectedGeneration !== current.generation
  ) {
    return { state: current, committed: false, persisted: !storageDegraded };
  }

  const next = updater(current);
  if (next === current) {
    return { state: current, committed: false, persisted: !storageDegraded };
  }

  const persisted = writeCalculatorSession(next);
  return { state: next, committed: true, persisted };
}

export interface ResetAllResult {
  ok: boolean;
  generation: number;
}

export function resetAllCalculatorSessions(): ResetAllResult {
  const current = readCalculatorSession();
  const next = resetAllTools(current);
  const storage = getSessionStorage();

  if (!storage) {
    memoryState = next;
    notifyListeners(next);
    return { ok: false, generation: next.generation };
  }

  let legacyCleared = true;
  for (const key of LEGACY_DRAFT_STORAGE_KEYS) {
    try {
      storage.removeItem(key);
    } catch {
      legacyCleared = false;
    }
  }

  const handoffsCleared = clearAllHandoffs();
  const persisted = writeCalculatorSession(next);

  return {
    ok: legacyCleared && handoffsCleared && persisted,
    generation: next.generation,
  };
}

export function resetInMemorySessionForTest(): void {
  memoryState = createEmptySessionState(0);
  storageDegraded = false;
  listeners.clear();
}
