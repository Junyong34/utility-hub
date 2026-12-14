export const SELECT_BACK_STATE_KEY = '__zentoSelectDismissId';

export interface HistoryLike {
  readonly state: unknown;
  pushState(data: unknown, unused: string, url?: string | URL | null): void;
  replaceState?(data: unknown, unused: string, url?: string | URL | null): void;
  back(): void;
}

export interface DismissOnBackCloseOptions {
  /** 옵션 선택 등으로 닫혀 URL 갱신(예: nuqs)을 보존해야 할 때 true */
  preserveHistory?: boolean;
}

export interface DismissOnBackController {
  onOpen(): void;
  onClose(options?: DismissOnBackCloseOptions): void;
  onPopState(): boolean;
  isPushed(): boolean;
}

export interface BrowserBackHost {
  history: HistoryLike;
  getCurrentUrl(): string;
  subscribePopState(listener: () => void): () => void;
}

export function getBrowserBackHost(): BrowserBackHost | null {
  const host = globalThis as {
    history?: HistoryLike;
    History?: { prototype?: { pushState?: HistoryLike['pushState'] } };
    location?: { href: string };
    addEventListener?: (type: 'popstate', listener: () => void) => void;
    removeEventListener?: (type: 'popstate', listener: () => void) => void;
  };

  if (
    !host.history ||
    !host.location ||
    typeof host.addEventListener !== 'function' ||
    typeof host.removeEventListener !== 'function'
  ) {
    return null;
  }

  const rawHistory = host.history;
  const nativePushState = host.History?.prototype?.pushState;
  const history: HistoryLike = {
    get state() {
      return rawHistory.state;
    },
    pushState(data, unused, url) {
      if (typeof nativePushState === 'function') {
        nativePushState.call(rawHistory, data, unused, url);
        return;
      }
      rawHistory.pushState(data, unused, url);
    },
    back() {
      rawHistory.back();
    },
  };
  const { location, addEventListener, removeEventListener } = host;

  return {
    history,
    getCurrentUrl: () => location.href,
    subscribePopState(listener: () => void) {
      addEventListener('popstate', listener);
      return () => removeEventListener('popstate', listener);
    },
  };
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

  return {
    onOpen() {
      if (pushed) {
        return;
      }
      openedUrl = getCurrentUrl();
      const nextState = {
        ...getStateRecord(history.state),
        [SELECT_BACK_STATE_KEY]: id,
      };
      history.pushState(nextState, '', openedUrl);
      pushed = true;
    },

    onPopState() {
      if (!pushed) {
        return false;
      }
      pushed = false;
      return true;
    },

    onClose(options?: DismissOnBackCloseOptions) {
      if (!pushed) {
        return;
      }
      pushed = false;
      const currentState = getStateRecord(history.state);
      if (currentState[SELECT_BACK_STATE_KEY] !== id) {
        return;
      }

      const closingUrl = getCurrentUrl();
      if (options?.preserveHistory || closingUrl !== openedUrl) {
        return;
      }

      history.back();
    },

    isPushed() {
      return pushed;
    },
  };
}
