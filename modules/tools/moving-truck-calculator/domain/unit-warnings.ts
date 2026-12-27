import { getEffectiveStacking } from './packing.ts';
import type { PlanWarning, TransportUnit } from './types.ts';

/** 'boxes-unknown'은 짐 하나가 아니라 목록 전체의 경고다. */
type UnitWarning = Exclude<PlanWarning, 'boxes-unknown'>;

/** 짐 하나가 일으키는 경고. 계산과 화면이 같은 판정을 쓰도록 여기서만 정한다. */
export function getUnitWarnings(unit: TransportUnit): UnitWarning[] {
  const warnings: UnitWarning[] = [];

  if (unit.weight.kind === 'unknown') warnings.push('weight-unknown');
  if (unit.weight.kind === 'estimated') warnings.push('weight-estimated');

  // 무게 상한을 넘으면 추정 단수를 쓰지 않으므로 실제로 적용한 적층을 본다.
  const stacking = getEffectiveStacking(unit);
  if (stacking.kind === 'estimated-layers') warnings.push('stacking-estimated');
  if (stacking.kind === 'unknown') warnings.push('stacking-unknown');

  if (unit.padding === 'estimated') warnings.push('padding-estimated');
  if (unit.padding === 'missing') warnings.push('padding-missing');

  if (unit.estimatedOrientations?.length) {
    warnings.push('orientation-estimated');
  }
  if (unit.requiresSpecialist) warnings.push('specialist-required');

  return warnings;
}
