'use client';

import type { ApartmentExploreHistoryState } from '../domain/contract.ts';

const HISTORY_STATE_KEY = 'zentoApartmentExplore';

function isExploreHistoryState(
  value: unknown
): value is ApartmentExploreHistoryState {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.query === 'string' &&
    (candidate.selectedComplexId === null ||
      typeof candidate.selectedComplexId === 'string') &&
    (candidate.selectedAreaM2 === null ||
      typeof candidate.selectedAreaM2 === 'number') &&
    typeof candidate.customPriceWon === 'number' &&
    typeof candidate.priceSourceLabel === 'string' &&
    typeof candidate.priceModified === 'boolean' &&
    (candidate.mobileView === 'map' ||
      candidate.mobileView === 'list' ||
      candidate.mobileView === 'detail')
  );
}

export function readExploreHistoryState(): ApartmentExploreHistoryState | null {
  if (typeof window === 'undefined') return null;

  const state = window.history.state;
  if (typeof state !== 'object' || state === null) {
    return null;
  }

  const nested = (state as Record<string, unknown>)[HISTORY_STATE_KEY];
  return isExploreHistoryState(nested) ? nested : null;
}

export function writeExploreHistoryState(
  exploreState: ApartmentExploreHistoryState,
  mode: 'replace' | 'push' = 'replace'
): void {
  if (typeof window === 'undefined') return;

  const currentState =
    typeof window.history.state === 'object' && window.history.state !== null
      ? (window.history.state as Record<string, unknown>)
      : {};

  const nextState = {
    ...currentState,
    [HISTORY_STATE_KEY]: exploreState,
  };

  if (mode === 'push') {
    window.history.pushState(nextState, '');
  } else {
    window.history.replaceState(nextState, '');
  }
}
