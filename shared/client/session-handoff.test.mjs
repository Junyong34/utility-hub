import assert from 'node:assert/strict';
import test from 'node:test';

import { readHandoff, writeHandoff } from './session-handoff.ts';

const KEY = 'zento:loan-handoff:v1';
const NOW = Date.UTC(2026, 11, 11, 3, 0, 0);
const THIRTY_MINUTES = 30 * 60 * 1000;

const LOAN = {
  id: 'existing-1',
  name: '보유 대출 1',
  loanType: 'mortgage',
  balance: 120_000_000,
  annualRate: 3.8,
  termMonths: 240,
  repaymentMethod: 'equal-payment',
  rateType: 'mixed',
  regionType: 'capital',
  introductoryPeriodMonths: 60,
};
const INCOME_ONLY = { annualIncome: 70_000_000, existingLoans: [LOAN] };
const FULL = {
  ...INCOME_ONLY,
  loanCommitment: 400_000_000,
  defenseFund: 55_000_000,
};

function createMemoryStorage({ quotaBytes = Infinity } = {}) {
  const items = new Map();

  return {
    getItem: key => items.get(key) ?? null,
    setItem(key, value) {
      if (value.length > quotaBytes) {
        throw new DOMException('quota exceeded', 'QuotaExceededError');
      }
      items.set(key, value);
    },
    removeItem: key => void items.delete(key),
  };
}

function installWindow(t, value) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'window', original);
    else delete globalThis.window;
  });
  Object.defineProperty(globalThis, 'window', { configurable: true, value });
}

function setupBrowser(t, options) {
  const sessionStorage = createMemoryStorage(options);
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  installWindow(t, { sessionStorage });
  return sessionStorage;
}

function storeEnvelope(storage, overrides) {
  storage.setItem(
    KEY,
    JSON.stringify({ version: 1, savedAt: NOW, value: FULL, ...overrides })
  );
}

test('returns every written value when all four fields are known', t => {
  setupBrowser(t);

  assert.equal(writeHandoff(KEY, FULL), true);
  assert.deepEqual(readHandoff(KEY), FULL);
});

test('returns only income and loans when the limit fields are unknown', t => {
  setupBrowser(t);

  assert.equal(writeHandoff(KEY, INCOME_ONLY), true);
  assert.deepEqual(readHandoff(KEY), INCOME_ONLY);
});

test('drops earlier limit fields when a later write omits them', t => {
  setupBrowser(t);
  writeHandoff(KEY, FULL);
  writeHandoff(KEY, INCOME_ONLY);

  assert.deepEqual(readHandoff(KEY), INCOME_ONLY);
});

test('returns null when nothing was written', t => {
  setupBrowser(t);

  assert.equal(readHandoff(KEY), null);
});

test('returns the value when just under 30 minutes have passed', t => {
  setupBrowser(t);
  writeHandoff(KEY, FULL);
  t.mock.timers.setTime(NOW + THIRTY_MINUTES - 1);

  assert.deepEqual(readHandoff(KEY), FULL);
});

for (const elapsed of [THIRTY_MINUTES, THIRTY_MINUTES + 1]) {
  test(`returns null and removes the entry when ${elapsed}ms have passed`, t => {
    const storage = setupBrowser(t);
    writeHandoff(KEY, FULL);
    t.mock.timers.setTime(NOW + elapsed);

    assert.equal(readHandoff(KEY), null);
    assert.equal(storage.getItem(KEY), null);
  });
}

for (const raw of ['{broken', '', 'null', '[]', '42']) {
  test(`returns null and removes the entry when the stored text is ${JSON.stringify(raw)}`, t => {
    const storage = setupBrowser(t);
    storage.setItem(KEY, raw);

    assert.equal(readHandoff(KEY), null);
    assert.equal(storage.getItem(KEY), null);
  });
}

for (const [label, overrides] of [
  ['the schema version differs', { version: 2 }],
  ['the schema version is missing', { version: undefined }],
  ['the saved time is in the future', { savedAt: NOW + 1 }],
  ['the saved time is not a number', { savedAt: String(NOW) }],
  ['the saved time is missing', { savedAt: undefined }],
  ['the value is missing', { value: undefined }],
]) {
  test(`returns null when ${label}`, t => {
    const storage = setupBrowser(t);
    storeEnvelope(storage, overrides);

    assert.equal(readHandoff(KEY), null);
  });
}

for (const [label, value] of [
  ['income is missing', { existingLoans: [] }],
  ['income is a string', { ...FULL, annualIncome: '70000000' }],
  ['income is negative', { ...FULL, annualIncome: -1 }],
  ['loans are missing', { annualIncome: 1 }],
  ['loans are not a list', { ...FULL, existingLoans: {} }],
  ['a loan is null', { ...FULL, existingLoans: [null] }],
  [
    'a loan has an unknown type',
    { ...FULL, existingLoans: [{ ...LOAN, loanType: 'other' }] },
  ],
  [
    'a loan balance is a string',
    { ...FULL, existingLoans: [{ ...LOAN, balance: '1' }] },
  ],
  ['the commitment is null', { ...FULL, loanCommitment: null }],
  ['the defense fund is a string', { ...FULL, defenseFund: '0' }],
]) {
  test(`returns null when ${label}`, t => {
    const storage = setupBrowser(t);
    storeEnvelope(storage, { value });

    assert.equal(readHandoff(KEY), null);
  });
}

test('returns only known fields when stored data has extra ones', t => {
  const storage = setupBrowser(t);
  storeEnvelope(storage, {
    value: {
      ...FULL,
      extra: 'x',
      existingLoans: [{ ...LOAN, extra: 'x' }],
    },
  });

  assert.deepEqual(readHandoff(KEY), FULL);
});

test('reports failure and leaves no older value when a write is invalid', t => {
  setupBrowser(t);
  writeHandoff(KEY, FULL);

  assert.equal(writeHandoff(KEY, { ...FULL, annualIncome: NaN }), false);
  assert.equal(readHandoff(KEY), null);
});

test('reports failure and leaves no older value when the quota is exceeded', t => {
  setupBrowser(t, { quotaBytes: 1000 });
  writeHandoff(KEY, FULL);
  const tooLarge = { ...FULL, existingLoans: Array(50).fill(LOAN) };

  assert.equal(writeHandoff(KEY, tooLarge), false);
  assert.equal(readHandoff(KEY), null);
});

test('reports failure without throwing when storage access is blocked', t => {
  installWindow(t, {
    get sessionStorage() {
      throw new DOMException('blocked', 'SecurityError');
    },
  });

  assert.equal(writeHandoff(KEY, FULL), false);
  assert.equal(readHandoff(KEY), null);
});

test('stores nothing on a server whose runtime has a global sessionStorage', t => {
  const storage = createMemoryStorage();
  const original = Object.getOwnPropertyDescriptor(
    globalThis,
    'sessionStorage'
  );
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'sessionStorage', original);
    else delete globalThis.sessionStorage;
  });
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: storage,
  });

  assert.equal(typeof window, 'undefined');
  assert.equal(writeHandoff(KEY, FULL), false);
  assert.equal(readHandoff(KEY), null);
  assert.equal(storage.getItem(KEY), null);
});
