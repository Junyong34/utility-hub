import type { InventoryRow, SpaceId } from '../../domain/types.ts';
import { SPACES } from '../../ui/calculator/spaces.ts';

/** 이보다 많이 담으면 마지막에 담은 공간만 펼친다. */
export const AUTO_OPEN_ROWS = 6;

/** 사용자가 직접 펼치거나 접은 공간. 없으면 자동으로 정한다. */
export type OpenSpaces = Partial<Record<SpaceId, boolean>>;

export interface RowGroup {
  spaceId: SpaceId;
  label: string;
  rows: InventoryRow[];
  quantity: number;
  open: boolean;
}

/** 담은 가구를 공간별로 묶는다. 고칠 값이 있는 공간은 언제나 펼친다. */
export function groupRowsBySpace(
  rows: readonly InventoryRow[],
  openSpaces: OpenSpaces,
  invalidRowIds: ReadonlySet<string>
): RowGroup[] {
  const lastSpaceId = rows.at(-1)?.spaceId;
  return SPACES.flatMap(({ id: spaceId, label }) => {
    const grouped = rows.filter(row => row.spaceId === spaceId);
    if (grouped.length === 0) return [];
    return [
      {
        spaceId,
        label,
        rows: grouped,
        quantity: grouped.reduce((sum, row) => sum + row.quantity, 0),
        open:
          grouped.some(row => invalidRowIds.has(row.id)) ||
          (openSpaces[spaceId] ??
            (rows.length <= AUTO_OPEN_ROWS || spaceId === lastSpaceId)),
      },
    ];
  });
}
