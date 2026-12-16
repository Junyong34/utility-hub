import test from 'node:test';
import assert from 'node:assert/strict';

import { normalizeInlineText } from './og-text.ts';

test('OG 문구는 글꼴에 없는 제곱미터 기호를 m²로 표시한다', () => {
  assert.equal(
    normalizeInlineText('㎡를 평으로,  평을 ㎡로\n바꿔요'),
    'm²를 평으로, 평을 m²로 바꿔요'
  );
});
