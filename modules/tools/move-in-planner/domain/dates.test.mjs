import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateDday,
  formatDateRange,
  formatDday,
  formatShortDate,
  maskAccountNumber,
} from '../public.ts';

test('D-day는 달력 날짜 차이로 계산하고 날짜가 없으면 null이다', () => {
  assert.equal(calculateDday('2027-01-22', '2026-12-10'), 43);
  assert.equal(calculateDday('2026-12-10', '2026-12-10'), 0);
  assert.equal(calculateDday('2026-12-08', '2026-12-10'), -2);
  assert.equal(calculateDday('', '2026-12-10'), null);
  assert.equal(calculateDday('2026-02-30', '2026-12-10'), null);
});

test('D-day 표기는 남은 날, 당일, 지난 날을 구분한다', () => {
  assert.deepEqual(
    [formatDday(43), formatDday(0), formatDday(-2), formatDday(null)],
    ['D-43', 'D-DAY', 'D+2', 'D-?']
  );
});

test('날짜 표기는 요일과 기간을 짧게 보여준다', () => {
  assert.equal(formatShortDate('2027-01-08'), '01.08 금');
  assert.equal(formatDateRange('2027-01-09', '2027-01-10'), '01.09–10');
  assert.equal(formatDateRange('2027-01-30', '2027-02-02'), '01.30–02.02');
});

test('계좌번호는 기본으로 숫자 끝 네 자리만 보여준다', () => {
  assert.equal(maskAccountNumber('110-123-456789'), '••••6789');
  assert.equal(maskAccountNumber('110-123-456789', 'full'), '110-123-456789');
  assert.equal(maskAccountNumber('  '), '');
});
