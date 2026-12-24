import assert from 'node:assert/strict';
import test from 'node:test';

import {
  commitToolField,
  createEmptySessionState,
  getDraftKey,
  resetAllTools,
  resetSingleTool,
} from '../../../../calculator-session/public.ts';
import { createDraftPersistence } from './draft-persistence.ts';

const TOOL_ID = 'moving-truck-calculator';
const NOW = 1_000;

/** 브라우저 저장소 경계만 메모리로 바꾼다. 세션 규칙은 실제 함수를 쓴다. */
function createSession() {
  let state = createEmptySessionState();
  const listeners = new Set();
  const write = next => {
    state = JSON.parse(JSON.stringify(next));
    for (const listener of [...listeners]) listener(state);
  };
  return {
    read: () => state,
    update(updater, expectedGeneration) {
      if (
        expectedGeneration !== undefined &&
        expectedGeneration !== state.generation
      )
        return { state, committed: false, persisted: true };
      write(updater(state));
      return { state, committed: true, persisted: true };
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    saved: () => state.drafts[getDraftKey(TOOL_ID)]?.values.inventoryJson,
    resetTool: (now = NOW) =>
      write(resetSingleTool(state, { toolId: TOOL_ID, now })),
    resetAll: () => write(resetAllTools(state)),
    editOtherTool: () =>
      write(
        commitToolField(state, {
          toolId: 'dsr-calculator',
          fieldName: 'income',
          value: '1',
        })
      ),
  };
}

function setup(t) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: NOW });
  const session = createSession();
  const resets = [];
  const persistence = createDraftPersistence({
    session,
    delayMs: 300,
    onReset: () => resets.push(persistence.getEpoch()),
    onSaved: () => {},
  });
  assert.equal(persistence.load(), null);
  return { session, persistence, resets, tick: ms => t.mock.timers.tick(ms) };
}

test('마지막 입력만 잠시 뒤 저장하고 다시 열면 읽는다', t => {
  const { session, persistence, tick } = setup(t);

  persistence.schedule('first');
  tick(200);
  persistence.schedule('second');
  tick(200);
  assert.equal(session.saved(), undefined);
  tick(100);

  assert.equal(session.saved(), 'second');
  assert.equal(persistence.load(), 'second');
});

for (const [name, reset] of [
  ['현재 도구', ({ persistence }) => persistence.resetCurrent()],
  ['다른 곳에서 한 현재 도구', ({ session }) => session.resetTool()],
  ['전체', ({ session }) => session.resetAll()],
]) {
  test(`${name} 초기화 전에 예약한 저장은 늦게 실행되지 않는다`, t => {
    const context = setup(t);
    context.persistence.schedule('before');
    context.tick(299);
    reset(context);
    context.tick(1_000);
    context.persistence.flush();

    assert.equal(context.session.saved(), undefined);
    assert.equal(context.resets.length, 1);
  });

  test(`${name} 초기화를 두 번 이어 해도 다음 입력은 저장된다`, t => {
    const context = setup(t);
    context.persistence.schedule('before');
    reset(context);
    reset(context);
    context.persistence.schedule('after');
    context.tick(300);

    assert.equal(context.session.saved(), 'after');
  });
}

test('이미 저장한 뒤 초기화해도 지운 입력이 돌아오지 않는다', t => {
  const { session, persistence, tick } = setup(t);
  persistence.schedule('saved');
  tick(300);
  persistence.resetCurrent();
  tick(1_000);

  assert.equal(persistence.load(), null);
  assert.equal(session.saved(), undefined);
});

test('초기화한 뒤 다른 계산기가 저장해도 새 입력을 초기화로 오해하지 않는다', t => {
  const { session, persistence, resets, tick } = setup(t);
  persistence.resetCurrent();
  persistence.schedule('new');
  session.editOtherTool();
  tick(300);

  assert.equal(resets.length, 1);
  assert.equal(session.saved(), 'new');
});

test('초기화할 때마다 번호가 올라가 이전 계산을 구분할 수 있다', t => {
  const { persistence, resets } = setup(t);
  const before = persistence.getEpoch();
  persistence.resetCurrent();
  persistence.resetCurrent();

  assert.deepEqual(resets, [before + 1, before + 2]);
});

test('화면을 떠나기 전에 기다리던 입력을 바로 저장한다', t => {
  const { session, persistence } = setup(t);
  persistence.schedule('leaving');
  persistence.dispose();

  assert.equal(session.saved(), 'leaving');
});

test('뒤로 돌아온 화면은 그사이 바뀐 저장값을 알아챈다', t => {
  const { session, persistence, tick } = setup(t);
  persistence.schedule('mine');
  tick(300);
  assert.equal(persistence.isStale(), false);

  session.update(state =>
    commitToolField(state, {
      toolId: TOOL_ID,
      fieldName: 'inventoryJson',
      value: 'other',
    })
  );
  assert.equal(persistence.isStale(), true);
});
