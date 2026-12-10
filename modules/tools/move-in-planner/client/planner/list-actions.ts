'use client';

import { moveItem } from '../../public';

/** id로 항목 하나를 고친다 */
export function patchById<T extends { id: string }>(
  items: readonly T[],
  id: string,
  patch: Partial<T>
): T[] {
  return items.map(item => (item.id === id ? { ...item, ...patch } : item));
}

export function removeById<T extends { id: string }>(
  items: readonly T[],
  id: string
): T[] {
  return items.filter(item => item.id !== id);
}

export function moveById<T extends { id: string }>(
  items: readonly T[],
  id: string,
  offset: -1 | 1
): T[] {
  return moveItem(
    items,
    items.findIndex(item => item.id === id),
    offset
  );
}
