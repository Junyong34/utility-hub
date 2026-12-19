import assert from 'node:assert/strict';
import test from 'node:test';
import { getPermitReferenceDate } from './land-permit-date.ts';

test('허가 후 네 달의 같은 날이 없으면 윤년을 반영해 말일을 안내한다', () => {
  assert.equal(getPermitReferenceDate('2026-12-18'), '2027-04-18');
  assert.equal(getPermitReferenceDate('2026-10-31'), '2027-02-28');
  assert.equal(getPermitReferenceDate('2027-10-31'), '2028-02-29');
});

test('허가일이 없거나 실제 달력 날짜가 아니면 참고일을 만들지 않는다', () => {
  for (const value of [
    '',
    '2026-02-29',
    '2026-7-01',
    '2026-13-01',
    '2026-03-00',
    '2026-01-01T03:00:00Z',
  ]) {
    assert.equal(getPermitReferenceDate(value), null);
  }
});
