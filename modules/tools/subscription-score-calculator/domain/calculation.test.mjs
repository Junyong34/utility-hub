import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateScore } from './calculation.ts';

const base = {
  notice: '2026-12-12',
  birth: '1998-12-15',
  joined: '2026-06-13',
  married: null,
  sold: null,
  spouse: null,
  parents: 0,
  young: 0,
  older: 0,
};
function score(extra = {}) {
  const result = calculateScore({ ...base, ...extra });
  assert.equal(result.kind, 'scored');
  return result;
}

test('30세 미만 미혼이면 0점이고 통장 6개월을 채우는 다음 날 1점이 오른다', () => {
  const result = score();
  assert.deepEqual(
    [result.housing, result.account, result.total, result.next],
    [0, 1, 6, '2026-12-13']
  );
});
test('30세 이전 혼인일과 최종 처분일 중 늦은 날부터 무주택기간을 센다', () => {
  const married = '2022-12-12';
  assert.equal(score({ married }).housing, 10);
  const result = score({ married, sold: '2024-12-13' });
  assert.deepEqual(
    [result.start, result.housing, result.next],
    ['2024-12-13', 4, '2026-12-13']
  );
});
test('부양가족 6명 이상과 무주택·가입 15년이면 배우자 통장을 더해도 84점이다', () => {
  const result = score({
    birth: '1981-12-12',
    married: '2005-01-01',
    joined: '2011-12-12',
    spouse: { birth: '1980-04-01', joined: '2010-12-12' },
    parents: 2,
    young: 4,
  });
  assert.deepEqual(
    [result.housing, result.family, result.account, result.total, result.next],
    [32, 35, 17, 84, null]
  );
});
test('배우자 통장 가입 1주년에는 합산점수가 1점 오른다', () => {
  const result = score({
    married: '2022-12-12',
    joined: '2024-08-01',
    spouse: { birth: '1996-01-01', joined: '2025-12-13' },
  });
  assert.deepEqual(
    [result.account, result.spousePoints, result.next],
    [5, 1, '2026-12-13']
  );
});
test('미성년 가입기간은 2024년 이전 최대 2년과 이후 기간을 합쳐 반영한다', () => {
  assert.equal(
    score({ birth: '2000-01-01', joined: '2003-01-01' }).accountStart,
    '2017-01-01'
  );
  assert.equal(
    score({ birth: '2007-01-01', joined: '2010-02-01' }).accountStart,
    '2022-01-01'
  );
});
test('통장 가입기간이 길어져도 배점이 떨어지거나 상한을 넘지 않는다', () => {
  let previous = 0;
  for (let m = 0; m <= 240; m++) {
    const joined = new Date(Date.UTC(2026, 11 - m, 12))
      .toISOString()
      .slice(0, 10);
    const { account } = score({ birth: '1970-05-03', joined });
    assert.ok(account >= previous && account <= 17);
    previous = account;
  }
});
test('지원 기간 밖이거나 날짜와 인원에 오류가 있으면 점수를 내지 않는다', () => {
  for (const extra of [
    { notice: '2027-07-01' },
    { joined: '2026-12-13' },
    { birth: '2001-02-29' },
    { parents: -1 },
    { older: null },
    { spouse: { birth: '1999-01-01', joined: '2024-12-12' } },
  ]) {
    assert.equal(calculateScore({ ...base, ...extra }).kind, 'unsupported');
  }
});

test('만 18세 전 혼인신고일은 직접 확인하도록 점수를 보류한다', () => {
  const result = calculateScore({ ...base, married: '2003-12-01' });
  assert.equal(result.kind, 'unsupported');
});
test('2027년 상반기 공고도 같은 별표 기준으로 가점을 계산한다', () => {
  for (const notice of ['2027-01-01', '2027-06-30']) {
    assert.equal(calculateScore({ ...base, notice }).kind, 'scored');
  }
});
