import assert from 'node:assert/strict';
import test from 'node:test';

import { CALCULATOR_SESSION_STORAGE_KEY, commitToolField } from '../public.ts';
import {
  isCalculatorSessionStorageDegraded,
  readCalculatorSession,
  resetAllCalculatorSessions,
  resetInMemorySessionForTest,
  updateCalculatorSession,
} from './session-store.ts';

function createMemoryStorage({
  throwOnSet = false,
  throwOnRemove = false,
} = {}) {
  const items = new Map();
  return {
    items,
    getItem: key => items.get(key) ?? null,
    setItem(key, value) {
      if (throwOnSet) {
        throw new DOMException('QuotaExceededError', 'QuotaExceededError');
      }
      items.set(key, value);
    },
    removeItem(key) {
      if (throwOnRemove) {
        throw new Error('blocked');
      }
      items.delete(key);
    },
    clear() {
      throw new Error('sessionStorage.clear() must never be called');
    },
  };
}

function installWindow(
  t,
  sessionStorage,
  localStorage = createMemoryStorage()
) {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  t.after(() => {
    resetInMemorySessionForTest();
    if (originalWindow) {
      Object.defineProperty(globalThis, 'window', originalWindow);
    } else {
      delete globalThis.window;
    }
  });
  resetInMemorySessionForTest();
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { sessionStorage, localStorage },
  });
}

test('resetAllCalculatorSessions는 계산기 세션·레거시 초안·handoff만 지우고 플래너 localStorage와 무관 키를 보존한다', t => {
  const sessionStorage = createMemoryStorage();
  const localStorage = createMemoryStorage();
  installWindow(t, sessionStorage, localStorage);

  localStorage.setItem('zento:move-in-planner:v1', '{"schedules":[1]}');
  localStorage.setItem('zento:finance:v1', '{"assets":100}');
  sessionStorage.setItem('zento:funds-draft:v1', '{"version":1,"value":{}}');
  sessionStorage.setItem('zento:dsr-draft:v1', '{"version":1,"value":{}}');
  sessionStorage.setItem('zento:funds-handoff:v1', '{"version":1}');
  sessionStorage.setItem('other-session-key', 'keep');

  const initial = updateCalculatorSession(state =>
    commitToolField(state, {
      toolId: 'home-hero',
      fieldName: 'salePrice',
      value: 600_000_000,
      sharedKey: 'purchase.priceWon',
      sharedValue: 600_000_000,
      now: 1000,
    })
  );
  assert.equal(initial.committed, true);
  assert.equal(initial.state.generation, 0);

  const resetResult = resetAllCalculatorSessions();
  assert.equal(resetResult.ok, true);
  assert.equal(resetResult.generation, 1);

  assert.equal(sessionStorage.getItem('zento:funds-draft:v1'), null);
  assert.equal(sessionStorage.getItem('zento:dsr-draft:v1'), null);
  assert.equal(sessionStorage.getItem('zento:funds-handoff:v1'), null);
  assert.equal(sessionStorage.getItem('other-session-key'), 'keep');
  assert.equal(
    localStorage.getItem('zento:move-in-planner:v1'),
    '{"schedules":[1]}'
  );
  assert.equal(localStorage.getItem('zento:finance:v1'), '{"assets":100}');

  const after = readCalculatorSession();
  assert.equal(after.generation, 1);
  assert.deepEqual(after.shared, {});
  assert.deepEqual(after.drafts, {});

  // 이전 generation을 가진 지연 쓰기는 차단된다.
  const staleWrite = updateCalculatorSession(
    state =>
      commitToolField(state, {
        toolId: 'home-hero',
        fieldName: 'salePrice',
        value: 800_000_000,
        sharedKey: 'purchase.priceWon',
        sharedValue: 800_000_000,
      }),
    0
  );
  assert.equal(staleWrite.committed, false);
  assert.equal(readCalculatorSession().shared['purchase.priceWon'], undefined);
});

test('저장소가 차단되거나 용량을 초과해도 인메모리로 계산 상태를 유지하고 전체 초기화 실패를 보고한다', t => {
  const sessionStorage = createMemoryStorage({
    throwOnSet: true,
    throwOnRemove: true,
  });
  installWindow(t, sessionStorage);

  const updated = updateCalculatorSession(state =>
    commitToolField(state, {
      toolId: 'home-hero',
      fieldName: 'salePrice',
      value: 500_000_000,
      sharedKey: 'purchase.priceWon',
      sharedValue: 500_000_000,
    })
  );
  assert.equal(updated.committed, true);
  assert.equal(updated.persisted, false);
  assert.equal(isCalculatorSessionStorageDegraded(), true);
  assert.equal(
    readCalculatorSession().shared['purchase.priceWon']?.value,
    500_000_000
  );
  assert.equal(sessionStorage.getItem(CALCULATOR_SESSION_STORAGE_KEY), null);

  const resetResult = resetAllCalculatorSessions();
  assert.equal(resetResult.ok, false);
});
