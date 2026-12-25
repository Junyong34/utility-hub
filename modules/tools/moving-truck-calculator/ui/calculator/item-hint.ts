import {
  formatPresetWidthRange,
  getSizePresets,
} from '../../domain/size-presets.ts';
import type { ItemDefinition } from '../../domain/types.ts';
import { formatSize } from './format.ts';

/** 고르기 전에 이 품목을 어떤 크기로 담게 되는지 한 줄로 알려 준다. */
export function describeItemHint({
  id,
  variants,
}: Pick<ItemDefinition, 'id' | 'variants'>): string {
  const presets = getSizePresets(id);
  const range = formatPresetWidthRange(presets);
  if (variants.length > 1)
    return `${range ? `${range} · ` : ''}예시 규격 ${variants.length}개`;
  if (variants.length === 1) return `예시 ${formatSize(variants[0].size)}`;
  if (presets.length === 0) return '크기 직접 입력';
  if (presets.length === 1) return `흔한 크기 ${formatSize(presets[0].size)}`;
  return range ? `${range} 선택 · 수정` : `흔한 크기 ${presets.length}개`;
}
