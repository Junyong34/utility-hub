import assert from 'node:assert/strict';
import test from 'node:test';
import { getTaxFilingDeadline } from './tax-filing.ts';

// 2026년 3월부터 2027년 6월까지 월말 신고 기한을 달력과 대조한 값.
const deadlines = [
  '2026-03-31',
  '2026-04-30',
  '2026-06-01',
  '2026-06-30',
  '2026-07-31',
  '2026-08-31',
  '2026-09-30',
  '2026-11-02',
  '2026-11-30',
  '2026-12-31',
  '2027-02-01',
  '2027-03-02',
  '2027-03-31',
  '2027-04-30',
  '2027-05-31',
  '2027-06-30',
];

test('2026년 어느 날에 양도·증여·상속해도 해당 월의 법정 신고 기한은 같다', () => {
  for (let day = 1; day <= 365; day++) {
    const date = new Date(Date.UTC(2026, 0, day));
    const iso = date.toISOString().slice(0, 10);
    assert.deepEqual(
      [
        getTaxFilingDeadline(iso, 2),
        getTaxFilingDeadline(iso, 3),
        getTaxFilingDeadline(iso, 6),
      ],
      [
        deadlines[date.getUTCMonth()],
        deadlines[date.getUTCMonth() + 1],
        deadlines[date.getUTCMonth() + 4],
      ],
      iso
    );
  }
});

test('잘못된 날짜와 확인하지 않은 연도에는 신고 기한을 추정하지 않는다', () => {
  for (const date of [
    '2026-02-29',
    '2026-1-01',
    '2025-12-31',
    '2027-01-01',
    '',
  ]) {
    assert.equal(getTaxFilingDeadline(date, 3), null);
  }
});
