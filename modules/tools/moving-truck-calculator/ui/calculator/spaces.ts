import type { InventoryRow, SpaceId } from '../../domain/types.ts';
import { formatSize } from './format.ts';

export const SPACES: readonly { id: SpaceId; label: string }[] = [
  { id: 'living', label: '거실' },
  { id: 'main-bedroom', label: '안방' },
  { id: 'small-bedroom', label: '작은방' },
  { id: 'kids-room', label: '아이방' },
  { id: 'kitchen', label: '주방' },
  { id: 'laundry', label: '세탁실' },
  { id: 'balcony', label: '베란다' },
  { id: 'etc', label: '기타' },
];

export function getSpaceLabel(spaceId: SpaceId): string {
  return SPACES.find(({ id }) => id === spaceId)?.label ?? '기타';
}

/** 이름이 같은 짐도 버튼을 구분할 수 있게 가구에는 공간, 박스에는 크기를 붙인다. */
export function getRowLabel(row: InventoryRow): string {
  if (row.kind === 'item') return `${getSpaceLabel(row.spaceId)} ${row.name}`;
  return row.size.widthMm > 0
    ? `${row.name} ${formatSize(row.size)}`
    : row.name;
}
