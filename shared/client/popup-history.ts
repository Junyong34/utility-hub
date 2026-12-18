import {
  createDismissOnBackController,
  type DismissOnBackController,
} from '@/shared/ui/dismiss-on-back';

const popups: (() => void)[] = [];
const entries: DismissOnBackController[] = [];
let closing = false;
let nextId = 0;

function handlePopState(event: PopStateEvent) {
  const entry = entries.at(-1);
  if (!entry?.onPopState()) return;
  // 같은 URL의 팝업 기록만 소비한다. 라우터와 목록의 페이지 복원은 실제 이동 때만 실행한다.
  event.stopImmediatePropagation();
  entries.pop();
  if (!closing) popups.pop()?.();
  closing = false;
  syncEntries();
}

export function listenForPopupBack() {
  window.addEventListener('popstate', handlePopState, true);
  return () => window.removeEventListener('popstate', handlePopState, true);
}

// 메뉴에서 확인창으로 교체되거나 Strict Mode에서 다시 마운트될 때는 같은 기록을 쓴다.
// history.back()은 비동기이므로 그동안 새로 열린 창은 popstate 이후에 등록한다.
function syncEntries(preserveHistory = false) {
  if (closing) return;
  while (entries.length > popups.length) {
    const entry = entries.at(-1)!;
    if (entry.onClose({ preserveHistory })) {
      closing = true;
      return;
    }
    entries.pop();
  }
  while (entries.length < popups.length) {
    const entry = createDismissOnBackController(
      String(++nextId),
      window.history,
      () => window.location.href
    );
    entry.onOpen();
    entries.push(entry);
  }
}

export function registerPopup(dismiss: () => void) {
  popups.push(dismiss);
  syncEntries();
  return (preserveHistory: boolean) => {
    const index = popups.indexOf(dismiss);
    if (index === -1) return;
    popups.splice(index, 1);
    queueMicrotask(() => syncEntries(preserveHistory));
  };
}
