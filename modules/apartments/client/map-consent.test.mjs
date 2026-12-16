import assert from 'node:assert/strict';
import test from 'node:test';

import {
  MAP_CONSENT_NOTICE_VERSION,
  MAP_CONSENT_STORAGE_KEY,
  getMapConsentClientSnapshot,
  getMapConsentServerSnapshot,
  grantMapConsent,
  hasMapConsent,
  parseMapConsentRecord,
  readMapConsentRecord,
  resetMapConsentStateForTests,
  revokeMapConsent,
} from './map-consent.ts';

function createMemoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
  };
}

test('parseMapConsentRecord_returns_record_when_version_and_timestamp_are_valid', () => {
  const raw = JSON.stringify({
    version: MAP_CONSENT_NOTICE_VERSION,
    consentedAt: '2026-12-16T04:00:00.000Z',
    extraField: 'ignored',
  });

  assert.deepEqual(parseMapConsentRecord(raw), {
    version: MAP_CONSENT_NOTICE_VERSION,
    consentedAt: '2026-12-16T04:00:00.000Z',
  });
});

test('parseMapConsentRecord_returns_null_when_version_mismatches_or_json_is_corrupt', () => {
  assert.equal(parseMapConsentRecord(null), null);
  assert.equal(parseMapConsentRecord('{broken-json'), null);
  assert.equal(
    parseMapConsentRecord(
      JSON.stringify({
        version: 'old-version',
        consentedAt: '2026-12-16T04:00:00.000Z',
      })
    ),
    null
  );
  assert.equal(
    parseMapConsentRecord(
      JSON.stringify({
        version: MAP_CONSENT_NOTICE_VERSION,
        consentedAt: 'not-a-date',
      })
    ),
    null
  );
});

test('grantMapConsent_persists_only_version_and_consentedAt_and_revoke_clears_it', t => {
  t.after(() => resetMapConsentStateForTests());
  resetMapConsentStateForTests();
  const storage = createMemoryStorage();

  assert.equal(hasMapConsent(storage), false);
  assert.equal(getMapConsentServerSnapshot(), 'pending');

  const result = grantMapConsent(storage);
  assert.equal(result.persisted, true);
  assert.equal(hasMapConsent(storage), true);

  const raw = storage.getItem(MAP_CONSENT_STORAGE_KEY);
  assert.ok(raw);
  const parsed = JSON.parse(raw);
  assert.deepEqual(Object.keys(parsed).sort(), ['consentedAt', 'version']);
  assert.equal(parsed.version, MAP_CONSENT_NOTICE_VERSION);
  assert.ok(readMapConsentRecord(storage));

  revokeMapConsent(storage);
  assert.equal(storage.getItem(MAP_CONSENT_STORAGE_KEY), null);
  assert.equal(hasMapConsent(storage), false);
});

test('grantMapConsent_falls_back_to_in_memory_consent_when_storage_throws', t => {
  t.after(() => resetMapConsentStateForTests());
  resetMapConsentStateForTests();

  const blockedStorage = {
    getItem() {
      throw new Error('SecurityError');
    },
    setItem() {
      throw new Error('QuotaExceededError');
    },
    removeItem() {
      throw new Error('SecurityError');
    },
  };

  const result = grantMapConsent(blockedStorage);
  assert.equal(result.persisted, false);
  assert.equal(hasMapConsent(blockedStorage), true);

  // window가 없는 환경에서도 기본 client snapshot 호출이 안전하다.
  assert.equal(typeof getMapConsentClientSnapshot(), 'string');

  revokeMapConsent(blockedStorage);
  assert.equal(hasMapConsent(blockedStorage), false);
});
