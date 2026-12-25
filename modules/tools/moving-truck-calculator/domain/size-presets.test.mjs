import assert from 'node:assert/strict';
import test from 'node:test';

import { MOVING_DATA } from './data.ts';
import {
  ITEM_SIZE_PRESETS,
  getDefaultSizePreset,
  getSizePresets,
} from './size-presets.ts';

test('ITEM_SIZE_PRESETS의 모든 키는 운영 품목 목록에 존재한다', () => {
  const itemIds = new Set(MOVING_DATA.items.map(item => item.id));
  const unknown = Object.keys(ITEM_SIZE_PRESETS).filter(id => !itemIds.has(id));

  assert.deepEqual(unknown, []);
});

test('대표 규격이 없는 품목은 모두 하나 이상의 흔한 크기 프리셋을 가진다', () => {
  const missing = MOVING_DATA.items
    .filter(item => item.variants.length === 0)
    .filter(item => getSizePresets(item.id).length === 0)
    .map(item => item.id);

  assert.deepEqual(missing, []);
});

test('모든 프리셋은 품목별 ID가 고유하고 세 변이 1~10000mm 정수다', () => {
  for (const [itemId, presets] of Object.entries(ITEM_SIZE_PRESETS)) {
    assert.ok(presets.length > 0, `${itemId} presets should not be empty`);
    assert.equal(
      new Set(presets.map(preset => preset.id)).size,
      presets.length,
      `${itemId} preset IDs must be unique`
    );
    for (const preset of presets) {
      for (const [axis, mm] of Object.entries(preset.size)) {
        assert.ok(
          Number.isInteger(mm) && mm >= 1 && mm <= 10_000,
          `${preset.id}.${axis}=${mm} out of range`
        );
      }
    }
    assert.ok(getDefaultSizePreset(itemId) !== null, itemId);
  }
});

test('소파 테이블은 100~260cm, 소파는 50~400cm 범위를 제공한다', () => {
  const widthRange = itemId => {
    const widths = getSizePresets(itemId).map(({ size }) => size.widthMm);
    return [Math.min(...widths), Math.max(...widths)];
  };
  assert.deepEqual(widthRange('coffee-table'), [1000, 2600]);
  assert.deepEqual(widthRange('sofa'), [500, 4000]);
});
