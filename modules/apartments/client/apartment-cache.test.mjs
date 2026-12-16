import assert from 'node:assert/strict';
import test from 'node:test';

import {
  APARTMENT_CACHE_TTL_MS,
  clearApartmentCache,
  readApartmentCache,
  sectionCacheKey,
  writeApartmentCache,
} from './apartment-cache.ts';

function createStorage({ maxChars = Infinity } = {}) {
  const items = new Map();
  const used = () =>
    [...items].reduce(
      (sum, [key, value]) => sum + key.length + value.length,
      0
    );
  return {
    get length() {
      return items.size;
    },
    key: index => [...items.keys()][index] ?? null,
    getItem: key => items.get(key) ?? null,
    setItem(key, value) {
      const previous = items.get(key);
      items.set(key, value);
      if (used() > maxChars) {
        if (previous === undefined) items.delete(key);
        else items.set(key, previous);
        throw new Error('QuotaExceededError');
      }
    },
    removeItem: key => items.delete(key),
  };
}

const KEY = sectionCacheKey('11500', 'kapt-A1', 'managementFee');
const START = Date.UTC(2026, 11, 16);

test('저장한 자료는 3일 안에는 그대로 쓰고 3일이 지나면 쓰지 않는다', () => {
  const storage = createStorage();
  writeApartmentCache(KEY, { fee: 1 }, { storage, now: START });

  assert.deepEqual(
    readApartmentCache(KEY, {
      storage,
      now: START + APARTMENT_CACHE_TTL_MS - 1,
    }),
    { fee: 1 }
  );
  assert.equal(
    readApartmentCache(KEY, { storage, now: START + APARTMENT_CACHE_TTL_MS }),
    null
  );
  assert.equal(storage.length, 0);
});

test('저장 공간이 부족하면 오래된 자료부터 지우고 새 자료를 남긴다', () => {
  const storage = createStorage({ maxChars: 400 });
  const body = 'x'.repeat(100);
  const keys = ['A1', 'A2', 'A3'].map(id =>
    sectionCacheKey('11500', id, 'sales')
  );
  keys.forEach((key, index) =>
    writeApartmentCache(key, body, { storage, now: START + index })
  );

  const now = START + 10;
  assert.equal(readApartmentCache(keys[0], { storage, now }), null);
  assert.equal(readApartmentCache(keys[2], { storage, now }), body);
});

test('저장소를 쓸 수 없거나 값이 깨져 있으면 캐시 없이 동작한다', () => {
  const blocked = {
    length: 0,
    key: () => null,
    getItem: () => {
      throw new Error('blocked');
    },
    setItem: () => {
      throw new Error('blocked');
    },
    removeItem: () => {},
  };
  writeApartmentCache(KEY, { fee: 1 }, { storage: blocked, now: START });
  assert.equal(readApartmentCache(KEY, { storage: blocked, now: START }), null);

  const broken = createStorage();
  broken.setItem(KEY, '{');
  assert.equal(readApartmentCache(KEY, { storage: broken, now: START }), null);
});

test('조회 기록 지우기는 단지 자료만 지우고 지도 동의는 남긴다', () => {
  const storage = createStorage();
  storage.setItem('zento:map-consent:v1', 'consent');
  writeApartmentCache(KEY, { fee: 1 }, { storage, now: START });

  clearApartmentCache(storage);

  assert.equal(readApartmentCache(KEY, { storage, now: START }), null);
  assert.equal(storage.getItem('zento:map-consent:v1'), 'consent');
});
