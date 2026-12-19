import assert from 'node:assert/strict';
import test from 'node:test';

import { resolveLandPermit } from '../public.ts';

test('서울과 경기 연장 지역은 해당 지정 기간의 시작일과 종료일을 포함한다', () => {
  for (const code of ['11500', '41465']) {
    const cases = [
      ['2025-10-19', 'review', null],
      ['2025-10-20', 'designated', '2026-12-31'],
      ['2026-12-31', 'designated', '2026-12-31'],
      ['2027-01-01', 'designated', '2027-06-30'],
      ['2027-06-30', 'designated', '2027-06-30'],
      ['2027-07-01', 'review', '2027-06-30'],
    ];
    for (const [date, status, endDate] of cases) {
      const result = resolveLandPermit(code, date);
      assert.deepEqual([result.status, result.endDate], [status, endDate]);
    }
  }
});

test('별도 유지 지역은 2026년 7월 5일부터 2027년 12월 31일까지 지정해 표시한다', () => {
  for (const code of ['41463', '41597', '41310']) {
    assert.equal(resolveLandPermit(code, '2026-07-04').status, 'review');
    for (const date of ['2026-07-05', '2027-12-31']) {
      const result = resolveLandPermit(code, date);
      assert.deepEqual(
        [result.status, result.endDate],
        ['designated', '2027-12-31']
      );
    }
    assert.equal(resolveLandPermit(code, '2028-01-01').status, 'review');
  }
});

test('용산정비창의 개별 지정은 용산구 전체를 연장하지 않는다', () => {
  const active = resolveLandPermit('11170', '2027-06-30');
  assert.deepEqual(
    [active.status, active.endDate],
    ['designated', '2027-06-30']
  );
  assert.match(active.message, /용산정비창 일대.*별도.*1년.*필지/);

  const expired = resolveLandPermit('11170', '2027-10-01');
  assert.deepEqual([expired.status, expired.endDate], ['review', '2027-06-30']);
  assert.match(expired.message, /용산정비창 일대.*별도.*1년.*필지/);
  assert.doesNotMatch(
    resolveLandPermit('11500', '2027-10-01').message,
    /용산정비창/
  );
});

test('현재 지정 기간과 발표에 따른 연장 기간을 구분해 안내한다', () => {
  const current = resolveLandPermit('11500', '2026-12-19');
  assert.match(current.message, /2025-10-20부터 2026-12-31까지/);
  assert.match(
    current.message,
    /2026-12-18 발표.*2027-01-01부터 2027-06-30까지/
  );
  const extended = resolveLandPermit('11500', '2027-01-01');
  assert.match(extended.message, /2027-01-01부터 2027-06-30까지/);
  const separate = resolveLandPermit('41463', '2027-01-01');
  assert.match(separate.message, /2026-07-05부터 2027-12-31까지/);
});

test('공고 목록 밖과 입력을 확인할 수 없는 경우를 구분한다', () => {
  const result = resolveLandPermit('41113', '2026-12-18');
  assert.deepEqual([result.status, result.endDate], ['outside', null]);
  assert.match(result.message, /2026-12-18 발표/);
  assert.doesNotMatch(result.message, /미지정|해제되었/);
  for (const [code, date] of [
    ['99999', '2026-12-18'],
    ['11', '2026-12-18'],
    ['1150010100', '2026-12-18'],
    ['11500', '2027-02-29'],
    ['11500', '2027-06-31'],
    ['11500', '2027-6-30'],
    ['11500', '2027-06-30T00:00:00Z'],
  ]) {
    const invalid = resolveLandPermit(code, date);
    assert.deepEqual([invalid.status, invalid.endDate], ['unknown', null]);
  }
  assert.equal(resolveLandPermit('11500', '2028-02-29').status, 'review');
});
