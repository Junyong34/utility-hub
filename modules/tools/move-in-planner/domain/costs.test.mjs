import test from 'node:test';
import assert from 'node:assert/strict';

import { summarizeCosts } from '../public.ts';

const cost = (estimated, actual, done) => ({
  id: `${estimated}-${actual}`,
  label: '',
  estimated,
  actual,
  done,
  memo: '',
});

test('부대비용 요약은 예상·실제 합계와 아직 내지 않은 금액, 완료율을 계산한다', () => {
  assert.deepEqual(
    summarizeCosts([
      cost(3_000_000, 2_800_000, true),
      cost(500_000, 0, false),
      cost(1_000_000, 1_200_000, false),
    ]),
    {
      totalCount: 3,
      doneCount: 1,
      totalEstimated: 4_500_000,
      totalActual: 4_000_000,
      unpaidAmount: 1_700_000,
      completionPercent: 33,
    }
  );
});

test('부대비용이 없으면 완료율은 0%다', () => {
  assert.equal(summarizeCosts([]).completionPercent, 0);
});
