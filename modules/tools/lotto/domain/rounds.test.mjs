import assert from 'node:assert/strict';
import test from 'node:test';

import { getLatestDrawnRound, getLottoDrawDate } from './rounds.ts';

test('draw_date_is_the_saturday_of_each_round', () => {
  assert.deepEqual([1, 2, 1256].map(getLottoDrawDate), [
    '2002-12-07',
    '2002-12-14',
    '2026-12-26',
  ]);
});

test('latest_round_changes_at_the_saturday_night_draw_in_korea', () => {
  assert.equal(
    getLatestDrawnRound(new Date('2026-12-26T20:00:00+09:00')),
    1255
  );
  assert.equal(
    getLatestDrawnRound(new Date('2026-12-26T21:00:00+09:00')),
    1256
  );
  assert.equal(
    getLatestDrawnRound(new Date('2027-01-02T20:00:00+09:00')),
    1256
  );
});
