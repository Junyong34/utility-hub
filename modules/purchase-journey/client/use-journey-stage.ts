'use client';

import { useSyncExternalStore } from 'react';

import { JOURNEY_STAGES, findStageIndexByHash } from '../domain/journey.ts';

/** `history.replaceState`는 `hashchange`를 보내지 않아 따로 알린다. */
const STAGE_SELECT_EVENT = 'purchase-journey:select';

function subscribeHash(callback: () => void) {
  window.addEventListener('hashchange', callback);
  window.addEventListener(STAGE_SELECT_EVENT, callback);
  return () => {
    window.removeEventListener('hashchange', callback);
    window.removeEventListener(STAGE_SELECT_EVENT, callback);
  };
}

/** 계산기에서 돌아왔을 때 같은 단계를 열 수 있게 현재 기록의 앵커만 바꾼다. */
export function replaceJourneyStage(index: number) {
  window.history.replaceState(
    window.history.state,
    '',
    `#${JOURNEY_STAGES[index].id}`
  );
  window.dispatchEvent(new Event(STAGE_SELECT_EVENT));
}

/** 고른 단계를 주소의 앵커에서 읽는다. 앵커가 없거나 모르는 값이면 `defaultIndex`다. */
export function useJourneyStage(defaultIndex: number) {
  const hash = useSyncExternalStore(
    subscribeHash,
    () => window.location.hash,
    () => ''
  );
  return { hash, selectedIndex: findStageIndexByHash(hash) ?? defaultIndex };
}
