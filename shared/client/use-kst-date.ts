'use client';

import { useSyncExternalStore } from 'react';

const OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
/** 이벤트나 effect 안에서 한국 날짜가 필요할 때 쓴다. 렌더링에는 `useKstDate`를 쓴다. */
export function getKstDate(): string {
  return new Date(Date.now() + OFFSET_MS).toISOString().slice(0, 10);
}
function subscribe(refresh: () => void): () => void {
  let timer: number;
  const schedule = () => {
    window.clearTimeout(timer);
    refresh();
    timer = window.setTimeout(
      schedule,
      DAY_MS - ((Date.now() + OFFSET_MS) % DAY_MS)
    );
  };
  schedule();
  window.addEventListener('pageshow', schedule);
  document.addEventListener('visibilitychange', schedule);
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener('pageshow', schedule);
    document.removeEventListener('visibilitychange', schedule);
  };
}
/** 서버에서 미리 만든 페이지는 브라우저 날짜가 확인될 때까지 정책 숫자를 표시하지 않는다. */
export function useKstDate(): string {
  return useSyncExternalStore(subscribe, getKstDate, () => '');
}
