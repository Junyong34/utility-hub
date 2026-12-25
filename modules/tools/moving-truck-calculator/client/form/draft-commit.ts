import { MAX_TOTAL_UNITS } from '../../domain/limits.ts';
import type { InventoryDraft, NormalizeInventory } from '../../domain/types.ts';
import { listExclusionChanges } from './draft-editing.ts';

const LIMIT_MESSAGE = `분해한 부품까지 더해 ${MAX_TOTAL_UNITS}개까지 계산할 수 있어요. 수량을 줄여 주세요.`;
const INVALID_MESSAGE =
  '확인이 필요한 값이 있어 담지 못했어요. 입력한 값을 확인해 주세요.';

/**
 * 바꾼 목록을 확정할 수 없으면 이유를, 있으면 null을 돌려준다.
 * 이미 고칠 값이 있는 목록은 문제를 늘리지 않는 수정만 받는다.
 */
export function findCommitError(
  checked: ReturnType<NormalizeInventory>,
  currentIssueCount: number
): string | null {
  if (checked.ok || checked.issues.length <= currentIssueCount) return null;
  return checked.issues.some(({ reason }) => reason === 'quantity-limit')
    ? LIMIT_MESSAGE
    : INVALID_MESSAGE;
}

/** 목록을 고치면서 함께 줄어든 제외 수량을 알린다. 그대로면 null. */
export function describeExclusionChanges(
  before: InventoryDraft,
  after: InventoryDraft
): string | null {
  const changes = listExclusionChanges(before, after);
  if (changes.length === 0) return null;
  return `짐 줄여 보기의 제외 수량도 맞췄어요: ${changes
    .map(({ name, from, to }) => `${name} ${from}개 → ${to}개`)
    .join(', ')}`;
}
