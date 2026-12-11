'use client';

import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/** 첫 브라우저 렌더링까지 입력을 기다릴 때 사용한다. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
}
