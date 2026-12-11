import assert from 'node:assert/strict';
import test from 'node:test';

import { getAcquisitionTaxDeadline } from '../public.ts';

function deadlineOf(acquisitionDate, registrationDate) {
  const { dueDate, rule } = getAcquisitionTaxDeadline({
    acquisitionDate,
    registrationDate,
  });
  return { dueDate, rule };
}

// 「지방세법」 제20조제1항, 「지방세기본법」 제23조, 「민법」 제157조(초일 불산입)
test('등기일을 모르면 취득일 다음 날부터 세어 60일째가 기한이다', () => {
  const cases = [
    ['2027-01-01', '2027-03-02'],
    ['2027-01-31', '2027-04-01'],
    ['2026-12-31', '2027-03-01'],
    // 윤년: 2028-02-29를 하루로 센다
    ['2027-12-31', '2028-02-29'],
    ['2028-01-01', '2028-03-01'],
    ['2028-02-29', '2028-04-29'],
  ];

  assert.deepEqual(
    cases.map(([acquisitionDate]) => deadlineOf(acquisitionDate)),
    cases.map(([, dueDate]) => ({
      dueDate,
      rule: 'sixty-days-from-acquisition',
    }))
  );
});

// 「지방세법」 제20조제4항
test('60일 안에 등기를 신청하면 등기 신청 접수일이 기한이다', () => {
  const acquisitionDate = '2027-01-01';

  assert.deepEqual(
    ['2027-01-01', '2027-01-15', '2027-03-01', '2027-03-02'].map(
      registrationDate => deadlineOf(acquisitionDate, registrationDate)
    ),
    ['2027-01-01', '2027-01-15', '2027-03-01', '2027-03-02'].map(dueDate => ({
      dueDate,
      rule: 'registration-filing',
    }))
  );
});

test('등기 신청이 60일보다 늦으면 취득일부터 60일째가 기한이다', () => {
  assert.deepEqual(deadlineOf('2027-01-01', '2027-03-03'), {
    dueDate: '2027-03-02',
    rule: 'sixty-days-from-acquisition',
  });
});

test('잔금일보다 먼저 등기를 신청하면 그 접수일이 기한이다', () => {
  assert.deepEqual(deadlineOf('2027-01-10', '2027-01-05'), {
    dueDate: '2027-01-05',
    rule: 'registration-filing',
  });
});

test('등기일을 모르면 먼저 등기할 때의 기한과 휴일 연장 미반영을 안내한다', () => {
  const { notice } = getAcquisitionTaxDeadline({
    acquisitionDate: '2027-01-01',
  });

  assert.match(notice, /그 전에 등기를 신청하면 접수일까지/);
  assert.match(notice, /공휴일.*반영하지 않았/);
});

test('60일째가 주말이어도 날짜를 늦추지 않고 연장 규정을 안내한다', () => {
  // 2027-03-06은 토요일이다
  const { dueDate, notice } = getAcquisitionTaxDeadline({
    acquisitionDate: '2027-01-05',
    registrationDate: '2027-04-01',
  });

  assert.equal(dueDate, '2027-03-06');
  assert.match(notice, /공휴일.*반영하지 않았/);
});

test('날짜가 YYYY-MM-DD 형식의 실제 날짜가 아니면 거부한다', () => {
  for (const invalid of [
    '',
    '2027-02-29',
    '2027-1-5',
    '2027-01-05T00:00:00Z',
  ]) {
    assert.throws(
      () => getAcquisitionTaxDeadline({ acquisitionDate: invalid }),
      RangeError
    );
    assert.throws(
      () =>
        getAcquisitionTaxDeadline({
          acquisitionDate: '2027-01-01',
          registrationDate: invalid,
        }),
      RangeError
    );
  }
});

test('실행 환경의 시간대와 서머타임이 달라도 기한 날짜가 같다', t => {
  const originalTimeZone = process.env.TZ;
  t.after(() => {
    if (originalTimeZone === undefined) delete process.env.TZ;
    else process.env.TZ = originalTimeZone;
  });

  const dueDates = [
    'Asia/Seoul',
    'UTC',
    'America/Los_Angeles',
    'Pacific/Kiritimati',
  ].map(timeZone => {
    process.env.TZ = timeZone;
    return deadlineOf('2027-02-01').dueDate;
  });

  assert.deepEqual(dueDates, Array(4).fill('2027-04-02'));
});
