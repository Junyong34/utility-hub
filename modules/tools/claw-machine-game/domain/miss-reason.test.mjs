import assert from 'node:assert/strict';
import test from 'node:test';

import { explainMiss } from './miss-reason.ts';

test('닿은 발과 들린 기록으로 실패 이유를 구분한다', () => {
  const reasons = [
    { touches: [], lifted: false },
    { touches: [1], lifted: false },
    { touches: [3], lifted: false },
    { touches: [2, 1], lifted: false },
    { touches: [2, 1], lifted: true },
  ].map(explainMiss);

  assert.deepEqual(reasons, [
    'missed',
    'one-sided',
    'slipped',
    'blocked',
    'dropped',
  ]);
});
