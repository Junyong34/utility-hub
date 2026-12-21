'use client';

import { parseApartmentBudget, type ApartmentBudget } from '../public.ts';

/** 금액은 URL과 방문 기록에 남기지 않고 이 탭의 sessionStorage에만 둔다. */
const BUDGET_STORAGE_KEY = 'zento:apartment-budget:v1';

export function readStoredBudget(): ApartmentBudget | null {
  try {
    return parseApartmentBudget(
      JSON.parse(window.sessionStorage.getItem(BUDGET_STORAGE_KEY) ?? 'null')
    );
  } catch {
    return null;
  }
}

export function storeBudget(budget: ApartmentBudget | null): void {
  try {
    if (budget)
      window.sessionStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(budget));
    else window.sessionStorage.removeItem(BUDGET_STORAGE_KEY);
  } catch {
    // 저장소가 막혀 있어도 현재 화면의 예산은 그대로 쓴다.
  }
}
