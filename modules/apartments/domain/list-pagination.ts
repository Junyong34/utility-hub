export const APARTMENT_LIST_PAGE_SIZE = 20;

export interface ApartmentListPage<T> {
  visibleItems: readonly T[];
  visibleCount: number;
  totalCount: number;
  remainingCount: number;
  nextBatchCount: number;
  hasMore: boolean;
}

function normalizePageSize(pageSize: number): number {
  return Number.isFinite(pageSize) && pageSize >= 1
    ? Math.floor(pageSize)
    : APARTMENT_LIST_PAGE_SIZE;
}

/**
 * 필터·정렬된 단지 목록을 현재 표시 개수만큼 잘라 페이징 메타데이터와 함께 반환한다.
 */
export function paginateApartmentList<T>(
  items: readonly T[],
  requestedCount: number,
  pageSize: number = APARTMENT_LIST_PAGE_SIZE
): ApartmentListPage<T> {
  const safePageSize = normalizePageSize(pageSize);
  const totalCount = items.length;

  if (totalCount === 0) {
    return {
      visibleItems: [],
      visibleCount: 0,
      totalCount: 0,
      remainingCount: 0,
      nextBatchCount: 0,
      hasMore: false,
    };
  }

  const normalizedRequested = Number.isFinite(requestedCount)
    ? Math.max(safePageSize, Math.floor(requestedCount))
    : safePageSize;
  const visibleCount = Math.min(totalCount, normalizedRequested);
  const remainingCount = Math.max(0, totalCount - visibleCount);
  const nextBatchCount = Math.min(safePageSize, remainingCount);

  return {
    visibleItems: items.slice(0, visibleCount),
    visibleCount,
    totalCount,
    remainingCount,
    nextBatchCount,
    hasMore: remainingCount > 0,
  };
}

/**
 * 선택·포커스 대상 단지가 현재 페이지 범위 밖에 있으면 해당 단지가 포함되는 페이지 경계까지 펼친다.
 */
export function resolveVisibleCountForItem<T>(
  items: readonly T[],
  currentCount: number,
  predicate: (item: T) => boolean,
  pageSize: number = APARTMENT_LIST_PAGE_SIZE
): number {
  const safePageSize = normalizePageSize(pageSize);
  const baseCount = Number.isFinite(currentCount)
    ? Math.max(safePageSize, Math.floor(currentCount))
    : safePageSize;
  const targetIndex = items.findIndex(predicate);

  if (targetIndex < 0 || targetIndex < baseCount) {
    return baseCount;
  }

  return Math.ceil((targetIndex + 1) / safePageSize) * safePageSize;
}
