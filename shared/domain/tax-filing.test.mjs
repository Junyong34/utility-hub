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

test('2027년에 양도하면 달력으로 확인한 두 달 뒤 말일까지 신고한다', () => {
  const expected = [
    '2027-03-31',
    '2027-04-30',
    '2027-05-31',
    '2027-06-30',
    '2027-08-02',
    '2027-08-31',
    '2027-09-30',
    '2027-11-01',
    '2027-11-30',
    '2027-12-31',
    '2028-01-31',
    '2028-02-29',
  ];
  assert.deepEqual(
    expected.map((_, month) =>
      getTaxFilingDeadline(`2027-${String(month + 1).padStart(2, '0')}-15`, 2)
    ),
    expected
  );
});

test('2027년 증여와 상속은 주말과 연휴를 건너뛴 말일까지 신고한다', () => {
  // 2028-04-30은 일요일, 5월 1일 노동절, 5월 2일 부처님오신날이라 5월 3일이 기한이다.
  const expected = [
    '2027-04-30',
    '2027-05-31',
    '2027-06-30',
    '2027-08-02',
    '2027-08-31',
    '2027-09-30',
    '2027-11-01',
    '2027-11-30',
    '2027-12-31',
    '2028-01-31',
    '2028-02-29',
    '2028-03-31',
    '2028-05-03',
    '2028-05-31',
    '2028-06-30',
  ];
  const deadlinesAfter = months =>
    Array.from({ length: 12 }, (_, month) =>
      getTaxFilingDeadline(
        `2027-${String(month + 1).padStart(2, '0')}-15`,
        months
      )
    );
  assert.deepEqual(deadlinesAfter(3), expected.slice(0, 12));
  assert.deepEqual(deadlinesAfter(6), expected.slice(3));
});

test('잘못된 날짜와 확인하지 않은 연도에는 신고 기한을 추정하지 않는다', () => {
  for (const date of [
    '2026-02-29',
    '2026-1-01',
    '2025-12-31',
    '2028-01-01',
    '',
  ]) {
    assert.equal(getTaxFilingDeadline(date, 2), null);
  }
});
