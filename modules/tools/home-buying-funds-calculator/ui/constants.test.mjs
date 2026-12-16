import assert from 'node:assert/strict';
import test from 'node:test';

import { CLEANING_FEE_PRESETS, INTERIOR_FEE_PRESETS } from '../public.ts';
import { PRESET_LABELS } from './constants.ts';

test('청소·인테리어 프리셋의 UI 표기값이 실제 계산 상수와 일치한다', () => {
  assert.deepEqual(
    {
      cleaningBasic: PRESET_LABELS.cleaningFee.basic,
      cleaningPremium: PRESET_LABELS.cleaningFee.premium,
      interiorBasic: PRESET_LABELS.interiorFee.basic,
      interiorStandard: PRESET_LABELS.interiorFee.standard,
      interiorPremium: PRESET_LABELS.interiorFee.premium,
    },
    {
      cleaningBasic: `기본 (${CLEANING_FEE_PRESETS.basic / 10_000}만원)`,
      cleaningPremium: `프리미엄 (${CLEANING_FEE_PRESETS.premium / 10_000}만원)`,
      interiorBasic: `부분 시공 (${(INTERIOR_FEE_PRESETS.basic / 10_000).toLocaleString('ko-KR')}만원)`,
      interiorStandard: `실속 올수리 (${(INTERIOR_FEE_PRESETS.standard / 10_000).toLocaleString('ko-KR')}만원)`,
      interiorPremium: `전체 리모델링 (${(INTERIOR_FEE_PRESETS.premium / 10_000).toLocaleString('ko-KR')}만원)`,
    }
  );
});
