'use client';

import type { ApartmentSectionKey } from '../domain/contract.ts';

/** 저장하는 자료의 모양이 바뀌면 버전을 올린다. 이전 버전은 다음 저장 때 지운다. */
const CACHE_PREFIX = 'zento:apartment-cache:';
const CACHE_VERSION_PREFIX = `${CACHE_PREFIX}v1:`;
const MAX_ENTRIES = 100;

export const APARTMENT_CACHE_TTL_MS = 3 * 24 * 60 * 60 * 1000;

export type ApartmentCacheStorage = Pick<
  Storage,
  'length' | 'key' | 'getItem' | 'setItem' | 'removeItem'
>;

interface CacheOptions {
  storage?: ApartmentCacheStorage | null;
  now?: number;
}

interface CacheEntry {
  savedAt: number;
  value: unknown;
}

export function sectionCacheKey(
  districtCode: string,
  complexId: string,
  section: ApartmentSectionKey
): string {
  return `${CACHE_VERSION_PREFIX}section:${districtCode}:${complexId}:${section}`;
}

export function districtSalesCacheKey(districtCode: string): string {
  return `${CACHE_VERSION_PREFIX}district-sales:${districtCode}`;
}

function getDefaultStorage(): ApartmentCacheStorage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function parseEntry(raw: string | null): CacheEntry | null {
  if (raw === null) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CacheEntry> | null;
    return typeof parsed?.savedAt === 'number' && parsed.value != null
      ? { savedAt: parsed.savedAt, value: parsed.value }
      : null;
  } catch {
    return null;
  }
}

function isFresh(entry: CacheEntry, now: number): boolean {
  const age = now - entry.savedAt;
  return age >= 0 && age < APARTMENT_CACHE_TTL_MS;
}

function listCacheKeys(storage: ApartmentCacheStorage): string[] {
  return Array.from({ length: storage.length }, (_, index) =>
    storage.key(index)
  ).filter((key): key is string => key?.startsWith(CACHE_PREFIX) === true);
}

/** 만료·손상된 자료를 지우고, 남은 키를 오래된 순으로 돌려준다. */
function pruneExpired(storage: ApartmentCacheStorage, now: number): string[] {
  const alive: Array<{ key: string; savedAt: number }> = [];
  for (const key of listCacheKeys(storage)) {
    const entry = key.startsWith(CACHE_VERSION_PREFIX)
      ? parseEntry(storage.getItem(key))
      : null;
    if (entry && isFresh(entry, now)) {
      alive.push({ key, savedAt: entry.savedAt });
    } else {
      storage.removeItem(key);
    }
  }
  return alive
    .sort((left, right) => left.savedAt - right.savedAt)
    .map(item => item.key);
}

export function readApartmentCache<T>(
  key: string,
  { storage = getDefaultStorage(), now = Date.now() }: CacheOptions = {}
): T | null {
  if (!storage) return null;
  try {
    const entry = parseEntry(storage.getItem(key));
    if (!entry) return null;
    if (!isFresh(entry, now)) {
      storage.removeItem(key);
      return null;
    }
    return entry.value as T;
  } catch {
    return null;
  }
}

export function writeApartmentCache(
  key: string,
  value: unknown,
  { storage = getDefaultStorage(), now = Date.now() }: CacheOptions = {}
): void {
  if (!storage) return;
  try {
    const raw = JSON.stringify({ savedAt: now, value } satisfies CacheEntry);
    const others = pruneExpired(storage, now).filter(item => item !== key);
    while (others.length >= MAX_ENTRIES) {
      storage.removeItem(others.shift()!);
    }
    for (;;) {
      try {
        storage.setItem(key, raw);
        return;
      } catch {
        const oldest = others.shift();
        if (oldest === undefined) return;
        storage.removeItem(oldest);
      }
    }
  } catch {
    // 저장소가 차단돼도 조회 결과는 화면에 그대로 보여준다.
  }
}

export function clearApartmentCache(
  storage: ApartmentCacheStorage | null = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    listCacheKeys(storage).forEach(key => storage.removeItem(key));
  } catch {
    // 저장소가 차단된 브라우저에는 지울 자료가 없다.
  }
}
