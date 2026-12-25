export const SELECT_BACK_STATE_KEY = '__zentoSelectDismissId';

export interface HistoryLike {
  readonly state: unknown;
  pushState(data: unknown, unused: string, url?: string | URL | null): void;
  replaceState(data: unknown, unused: string, url?: string | URL | null): void;
  back(): void;
}

export interface DismissOnBackCloseOptions {
  /** 옵션 선택 등으로 닫혀 URL 갱신(예: nuqs)을 보존해야 할 때 true */
  preserveHistory?: boolean;
}

export interface DismissOnBackController {
  onOpen(): void;
  onClose(options?: DismissOnBackCloseOptions): boolean;
  onPopState(): boolean;
  isPushed(): boolean;
}

function getStateRecord(state: unknown): Record<string, unknown> {
  if (state !== null && typeof state === 'object' && !Array.isArray(state)) {
    return state as Record<string, unknown>;
  }
  return {};
}

export function createDismissOnBackController(
  id: string,
  history: HistoryLike,
  getCurrentUrl: () => string
): DismissOnBackController {
  let pushed = false;
  let openedUrl = '';
  let parentId: unknown;
  let stateOnClose: Record<string, unknown> | null = null;
  let stopTracking: (() => void) | null = null;

  /** 현재 상태에서 팝업 식별자만 열기 전으로 돌린 값 */
  function readStateWithoutPopup() {
    const state = { ...getStateRecord(history.state) };
    if (parentId === undefined) delete state[SELECT_BACK_STATE_KEY];
    else state[SELECT_BACK_STATE_KEY] = parentId;
    return state;
  }

  // history.back()은 비동기다. 이동이 끝나기 전에 화면이 쓴 상태는 사라질 팝업 기록에
  // 남으므로, 아래 기록으로 옮길 수 있게 마지막 값을 따라간다.
  function trackStateUntilPop() {
    const replaceState = history.replaceState;
    history.replaceState = (...args) => {
      replaceState.apply(history, args);
      if (
        stateOnClose &&
        getStateRecord(history.state)[SELECT_BACK_STATE_KEY] === id
      ) {
        stateOnClose = readStateWithoutPopup();
      }
    };
    const tracked = history.replaceState;
    stopTracking = () => {
      if (history.replaceState === tracked) history.replaceState = replaceState;
      stopTracking = null;
    };
  }

  return {
    onOpen() {
      if (pushed) {
        return;
      }
      openedUrl = getCurrentUrl();
      parentId = getStateRecord(history.state)[SELECT_BACK_STATE_KEY];
      const nextState = {
        ...getStateRecord(history.state),
        [SELECT_BACK_STATE_KEY]: id,
      };
      history.pushState(nextState, '', openedUrl);
      pushed = true;
    },

    onPopState() {
      if (
        (!pushed && !stateOnClose) ||
        getCurrentUrl() !== openedUrl ||
        getStateRecord(history.state)[SELECT_BACK_STATE_KEY] !== parentId
      ) {
        return false;
      }
      stopTracking?.();
      if (stateOnClose) {
        history.replaceState(stateOnClose, '');
        stateOnClose = null;
      }
      pushed = false;
      return true;
    },

    onClose(options?: DismissOnBackCloseOptions) {
      if (!pushed) {
        return false;
      }
      pushed = false;
      const currentState = getStateRecord(history.state);
      if (currentState[SELECT_BACK_STATE_KEY] !== id) {
        return false;
      }

      const closingUrl = getCurrentUrl();
      if (options?.preserveHistory || closingUrl !== openedUrl) {
        return false;
      }

      // 선택을 확정하며 갱신한 탐색 상태는 유지하고 팝업 식별자만 원래대로 돌린다.
      stateOnClose = readStateWithoutPopup();
      trackStateUntilPop();
      history.back();
      return true;
    },

    isPushed() {
      return pushed;
    },
  };
}
