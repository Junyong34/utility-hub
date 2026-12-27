export interface SlotSelectorLayoutInput {
  slotCount: number;
  rowCount: number;
  buttonsHeight: number;
  availableStageHeight: number | null;
  otherHeaderHeight: number;
  minBodyHeight: number;
}

/**
 * 측정된 버튼들의 offsetTop 배열에서 tolerancePx 이내를 같은 줄로 묶어
 * 실제 줄 수를 계산한다.
 */
export function countWrappedRows(
  tops: readonly number[],
  tolerancePx = 2
): number {
  if (tops.length === 0) return 0;
  const sorted = [...tops].sort((a, b) => a - b);
  let rows = 1;
  let currentTop = sorted[0];
  for (let i = 1; i < sorted.length; i += 1) {
    if (sorted[i] - currentTop > tolerancePx) {
      rows += 1;
      currentTop = sorted[i];
    }
  }
  return rows;
}

/**
 * 3대 이상 '볼 차량' 선택기를 버튼 그룹으로 펼칠지 FormSelect로 접을지 결정한다.
 * - 2대 이하는 기존 SegmentedControl을 유지한다.
 * - 3대 이상이 2줄을 넘으면 FormSelect로 전환한다.
 * - 2줄 이내여도 남은 적재함 높이에 최소 장면·도구가 들어가지 않으면 전환한다.
 */
export function shouldCollapseSlotsToSelect({
  slotCount,
  rowCount,
  buttonsHeight,
  availableStageHeight,
  otherHeaderHeight,
  minBodyHeight,
}: SlotSelectorLayoutInput): boolean {
  if (slotCount <= 2) return false;
  if (rowCount > 2) return true;
  if (
    availableStageHeight !== null &&
    availableStageHeight > 0 &&
    otherHeaderHeight + buttonsHeight + minBodyHeight > availableStageHeight
  ) {
    return true;
  }
  return false;
}
