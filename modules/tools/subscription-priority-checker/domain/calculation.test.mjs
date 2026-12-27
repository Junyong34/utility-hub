import test from 'node:test';
import assert from 'node:assert/strict';
import { checkPriority, recognizedPayment } from './calculation.ts';

const base = {
  notice: '2026-12-12',
  joined: '2024-12-13',
  account: 'combined',
  payments: 24,
  deposit: 3_000_000,
  address: '11110',
  district: '11110',
  designation: 'auto',
  area: 85,
  head: true,
  homes: 0,
  won: false,
  nextPayment: null,
};
function evaluate(extra = {}) {
  const r = checkPriority({ ...base, ...extra });
  assert.equal(r.kind, 'evaluated');
  return r;
}

test('규제지역 가입기간이 하루 모자라면 두 유형 모두 다음 날 기간을 채운다', () => {
  const { national, privateHousing } = evaluate();
  for (const r of [national, privateHousing]) {
    assert.deepEqual([r.status, r.expected], ['unmet', '2026-12-13']);
  }
  assert.equal(evaluate({ joined: '2024-12-12' }).national.status, 'met');
});
test('같은 단지도 주소지에 따라 예치금이 달라지고 통합 전 광주와 전남이 구분된다', () => {
  for (const [address, amount] of [
    ['11110', 300],
    ['26110', 300],
    ['28185', 250],
    ['12210', 250],
    ['12110', 200],
    ['41111', 200],
  ]) {
    const r = evaluate({ address, deposit: 2_000_000 });
    assert.deepEqual(
      [r.required, r.shortage],
      [amount * 10000, (amount - 200) * 10000]
    );
  }
});
test('예치금은 면적 경계를 넘을 때만 증가하고 부족액은 음수가 되지 않는다', () => {
  for (let i = 1; i <= 1600; i++) {
    const area = i / 10;
    const result = evaluate({ area, deposit: 4_000_000 });
    const expected =
      (area <= 85 ? 300 : area <= 102 ? 600 : area <= 135 ? 1000 : 1500) *
      10000;
    assert.deepEqual(
      [result.required, result.shortage],
      [expected, Math.max(0, expected - 4_000_000)]
    );
  }
});
test('납입 인정액은 2024년 11월분부터 10만원에서 25만원으로 바뀐다', () => {
  for (let amount = 0; amount < 500_000; amount += 1247) {
    assert.equal(
      recognizedPayment('2024-10', amount),
      Math.min(amount, 100_000)
    );
    assert.equal(
      recognizedPayment('2024-11', amount),
      Math.min(amount, 250_000)
    );
  }
});
test('납입 횟수가 부족하면 다음 인정일부터 매달 1회씩 채울 때의 날짜를 보여준다', () => {
  const r = evaluate({ payments: 22, nextPayment: '2026-12-31' });
  assert.equal(r.national.expected, '2027-01-31');
  assert.equal(r.privateHousing.expected, '2026-12-13');
  assert.equal(evaluate({ payments: 22 }).national.expected, null);
});
test('규제지역 세대 정보 누락과 당첨 이력을 구별하고 1주택은 민영만 가능하다', () => {
  for (const [extra, status] of [
    [{ head: null }, 'needs-review'],
    [{ won: true }, 'unmet'],
    [{ homes: 2 }, 'unmet'],
    [{ homes: 1 }, 'met'],
  ]) {
    const r = evaluate({ ...extra, joined: '2020-01-01' });
    assert.equal(r.privateHousing.status, status);
    if (extra.homes === 1) assert.equal(r.national.status, 'unmet');
  }
});
test('위축지역은 1개월을 적용하고 일반 지역의 가입기간과 납입횟수는 수도권에 따라 나눈다', () => {
  for (const [district, designation, months] of [
    ['28185', 'auto', 12],
    ['26110', 'auto', 6],
    ['26110', 'shrinking', 1],
  ]) {
    const r = evaluate({
      district,
      designation,
      joined: '2026-11-12',
      payments: 0,
    });
    assert.equal(r.months, months);
    assert.equal(r.national.status, months === 1 ? 'met' : 'unmet');
  }
});
test('청약저축과 청약부금은 각각 대상 주택과 면적 제한을 지킨다', () => {
  const savings = evaluate({ joined: '2010-01-01', account: 'savings' });
  assert.deepEqual(
    [savings.privateHousing.status, savings.national.status, savings.shortage],
    ['unmet', 'met', null]
  );
  assert.equal(
    evaluate({
      account: 'installment',
      area: 86,
      joined: '2010-01-01',
      deposit: 10000000,
    }).privateHousing.status,
    'unmet'
  );
});
test('지원하지 않는 공고일과 잘못된 지역은 판정을 내리지 않는다', () => {
  for (const extra of [
    { notice: '2027-07-01' },
    { district: '00000' },
    { joined: '2026-12-13' },
    { payments: -1 },
  ]) {
    assert.equal(checkPriority({ ...base, ...extra }).kind, 'unsupported');
  }
});

test('민영주택은 공고일에 예치금이 모자라면 추가 납입을 가정해 충족일을 확정하지 않는다', () => {
  const { privateHousing, shortage } = evaluate({ deposit: 2999999 });
  assert.deepEqual(
    [privateHousing.status, privateHousing.expected, shortage],
    ['unmet', null, 1]
  );
});

test('지역 구분을 직접 확인했다면 자동 추정과 구별한다', () => {
  assert.equal(evaluate().estimatedZone, true);
  assert.equal(evaluate({ designation: 'ordinary' }).estimatedZone, false);
});

test('2027년 상반기 공고도 같은 1순위 요건으로 판정한다', () => {
  for (const notice of ['2027-01-01', '2027-06-30']) {
    assert.equal(checkPriority({ ...base, notice }).kind, 'evaluated');
  }
});
