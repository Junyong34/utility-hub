import assert from 'node:assert/strict';
import test from 'node:test';

import {
  SELECT_BACK_STATE_KEY,
  createDismissOnBackController,
} from './dismiss-on-back.ts';

function createFakeHistory(initialState = { __NA: true, tree: ['root'] }) {
  const stack = [
    { state: initialState, url: 'https://zento.kr/tools/mortgage' },
  ];
  let index = 0;
  let backCalls = 0;

  return {
    get state() {
      return stack[index]?.state ?? null;
    },
    get currentUrl() {
      return stack[index]?.url ?? '';
    },
    get length() {
      return stack.length;
    },
    get index() {
      return index;
    },
    get backCalls() {
      return backCalls;
    },
    pushState(data, _unused, url) {
      stack.splice(index + 1);
      stack.push({ state: data, url: String(url ?? '') });
      index = stack.length - 1;
    },
    replaceState(data, _unused, url) {
      stack[index] = {
        state: data,
        url: String(url ?? stack[index]?.url ?? ''),
      };
    },
    back() {
      backCalls += 1;
      if (index > 0) {
        index -= 1;
      }
    },
  };
}

test('preserves_existing_history_state_and_dismisses_on_popstate_without_extra_back', () => {
  const history = createFakeHistory({ __NA: true, tree: ['mortgage'] });
  const controller = createDismissOnBackController(
    'select-1',
    history,
    () => history.currentUrl
  );

  controller.onOpen();

  assert.equal(history.index, 1);
  assert.deepEqual(history.state, {
    __NA: true,
    tree: ['mortgage'],
    [SELECT_BACK_STATE_KEY]: 'select-1',
  });

  // 브라우저 뒤로가기 시뮬레이션
  history.back();
  const shouldDismiss = controller.onPopState();
  assert.equal(shouldDismiss, true);
  assert.equal(controller.isPushed(), false);

  // 닫힘 처리 후 onClose가 호출돼도 추가 history.back()은 호출하지 않음
  const backCountAfterPop = history.backCalls;
  controller.onClose();
  assert.equal(history.backCalls, backCountAfterPop);
});

test('pops_virtual_history_entry_when_closed_normally', () => {
  const history = createFakeHistory();
  const controller = createDismissOnBackController(
    'select-2',
    history,
    () => history.currentUrl
  );

  controller.onOpen();
  assert.equal(history.index, 1);

  controller.onClose();
  assert.equal(history.index, 0);
  assert.equal(history.backCalls, 1);
  assert.equal(controller.isPushed(), false);
});

test('closing_a_popup_keeps_changes_on_the_page_below_it', () => {
  const history = createFakeHistory({ district: '강서구' });
  const popup = createDismissOnBackController(
    'region',
    history,
    () => history.currentUrl
  );
  popup.onOpen();
  history.replaceState({ ...history.state, district: '강남구' }, '');
  popup.onClose();
  assert.equal(popup.onPopState(), true);
  assert.deepEqual(history.state, { district: '강남구' });
});

test('closing_a_popup_keeps_changes_made_while_the_browser_is_still_going_back', () => {
  const history = createFakeHistory({ district: '강서구' });
  // 실제 브라우저의 back()은 비동기라 이동이 끝나기 전에도 상태를 쓸 수 있다.
  const goBack = history.back;
  history.back = () => {};
  const popup = createDismissOnBackController(
    'region',
    history,
    () => history.currentUrl
  );
  popup.onOpen();
  history.replaceState({ ...history.state, district: '양천구' }, '');
  popup.onClose();
  history.replaceState({ ...history.state, mapView: { zoom: 14 } }, '');
  goBack();
  assert.equal(popup.onPopState(), true);
  assert.deepEqual(history.state, {
    district: '양천구',
    mapView: { zoom: 14 },
  });

  // 닫힌 뒤의 변경은 평소처럼 기록된다.
  history.replaceState({ district: '강남구' }, '');
  assert.deepEqual(history.state, { district: '강남구' });
});

test('back_dismisses_only_the_innermost_open_popup', () => {
  const history = createFakeHistory();
  const parent = createDismissOnBackController(
    'parent',
    history,
    () => history.currentUrl
  );
  const nested = createDismissOnBackController(
    'nested',
    history,
    () => history.currentUrl
  );
  parent.onOpen();
  nested.onOpen();
  history.back();
  assert.equal(parent.onPopState(), false);
  assert.equal(nested.onPopState(), true);
  history.back();
  assert.equal(parent.onPopState(), true);
});

test('skips_history_back_when_current_state_was_replaced_by_navigation', () => {
  const history = createFakeHistory();
  const controller = createDismissOnBackController(
    'select-3',
    history,
    () => history.currentUrl
  );

  controller.onOpen();
  // 사용자가 다른 경로로 이동해 state가 바뀐 상황
  history.pushState(
    { __NA: true, nextPage: true },
    '',
    'https://zento.kr/blog'
  );

  controller.onClose();
  assert.equal(history.backCalls, 0);
  assert.equal(history.currentUrl, 'https://zento.kr/blog');
});

test('skips_history_back_and_replace_when_closed_by_selection', () => {
  const history = createFakeHistory({ __NA: true, tree: ['tax'] });
  const controller = createDismissOnBackController(
    'select-4',
    history,
    () => history.currentUrl
  );

  controller.onOpen();
  // 옵션 선택으로 URL 쿼리가 갱신된 상황 (예: nuqs replaceState)
  history.replaceState(
    history.state,
    '',
    'https://zento.kr/tools/acquisition-tax-calculator?region=28'
  );

  controller.onClose({ preserveHistory: true });

  assert.equal(history.backCalls, 0);
  assert.equal(controller.isPushed(), false);
  assert.equal(
    history.currentUrl,
    'https://zento.kr/tools/acquisition-tax-calculator?region=28'
  );
  // 닫힌 뒤 popstate가 와도 더 이상 가로채지 않음
  assert.equal(controller.onPopState(), false);
});
