'use client';

export const MAP_CONSENT_STORAGE_KEY = 'zento:map-consent:v1';
export const MAP_CONSENT_NOTICE_VERSION = '2026-12-16-v1';

export interface MapConsentRecord {
  version: string;
  consentedAt: string;
}

export type MapConsentStatus = 'pending' | 'granted' | 'prompt';

export interface MapConsentStorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

let memoryConsented = false;
const listeners = new Set<() => void>();

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

function getDefaultStorage(): MapConsentStorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function parseMapConsentRecord(
  raw: string | null,
  expectedVersion: string = MAP_CONSENT_NOTICE_VERSION
): MapConsentRecord | null {
  if (typeof raw !== 'string' || raw.trim() === '') {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return null;
  }

  const candidate = parsed as Record<string, unknown>;
  if (
    candidate.version !== expectedVersion ||
    typeof candidate.consentedAt !== 'string' ||
    candidate.consentedAt.trim() === '' ||
    Number.isNaN(Date.parse(candidate.consentedAt))
  ) {
    return null;
  }

  return {
    version: candidate.version,
    consentedAt: candidate.consentedAt,
  };
}

export function createMapConsentRecord(
  now: Date = new Date(),
  version: string = MAP_CONSENT_NOTICE_VERSION
): MapConsentRecord {
  return {
    version,
    consentedAt: now.toISOString(),
  };
}

export function readMapConsentRecord(
  storage: MapConsentStorageLike | null = getDefaultStorage()
): MapConsentRecord | null {
  if (!storage) return null;
  try {
    return parseMapConsentRecord(storage.getItem(MAP_CONSENT_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function hasMapConsent(
  storage: MapConsentStorageLike | null = getDefaultStorage()
): boolean {
  if (readMapConsentRecord(storage) !== null) {
    return true;
  }
  return memoryConsented;
}

export function grantMapConsent(
  storage: MapConsentStorageLike | null = getDefaultStorage()
): { persisted: boolean } {
  memoryConsented = true;
  let persisted = false;

  if (storage) {
    try {
      const record = createMapConsentRecord();
      storage.setItem(MAP_CONSENT_STORAGE_KEY, JSON.stringify(record));
      persisted = true;
    } catch {
      persisted = false;
    }
  }

  notifyListeners();
  return { persisted };
}

export function revokeMapConsent(
  storage: MapConsentStorageLike | null = getDefaultStorage()
): void {
  memoryConsented = false;
  if (storage) {
    try {
      storage.removeItem(MAP_CONSENT_STORAGE_KEY);
    } catch {
      // 저장소 접근이 차단되어도 현재 방문 동의는 해제한다.
    }
  }
  notifyListeners();
}

export function subscribeMapConsent(listener: () => void): () => void {
  listeners.add(listener);

  if (typeof window === 'undefined') {
    return () => {
      listeners.delete(listener);
    };
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === MAP_CONSENT_STORAGE_KEY) {
      memoryConsented = readMapConsentRecord() !== null;
      notifyListeners();
    }
  };

  window.addEventListener('storage', handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', handleStorage);
  };
}

export function getMapConsentClientSnapshot(): MapConsentStatus {
  return hasMapConsent() ? 'granted' : 'prompt';
}

export function getMapConsentServerSnapshot(): MapConsentStatus {
  return 'pending';
}

export function resetMapConsentStateForTests(): void {
  memoryConsented = false;
  listeners.clear();
}
