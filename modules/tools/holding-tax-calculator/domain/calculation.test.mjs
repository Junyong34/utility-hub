import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateHoldingTax } from '../public.ts';

const assess = ({
  assessmentDate = '2027-06-01',
  contractDate,
  closingDate,
  registrationDate,
  ...changes
}) =>
  calculateHoldingTax({
    assessmentDate,
    contractDate,
    closingDate,
    registrationDate,
    property: {
      price: 1_400_000_000,
      homes: 1,
      resident: true,
      residenceMonths: 72,
      age: 52,
      share: 100,
      regulated: false,
      ...changes,
    },
  });

test('2027년은 세액 없이 납기와 확인할 사유만 안내하고 7월 말 주말을 이월한다', () => {
  const { reasons, ...result } = assess({});
  assert.deepEqual(result, {
    kind: 'schedule',
    assessmentDate: '2027-06-01',
    payer: 'unknown',
    deadlines: ['2027-08-02', '2027-09-30', '2027-12-15'],
  });
  assert.match(reasons[0], /재산세/);
  assert.match(reasons[1], /종합부동산세/);
  assert.match(reasons[2], /전년도/);
});

test('다른 연도에는 입력한 금액이나 2027년 일정을 반환하지 않는다', () => {
  for (const year of [2026, 2028, 2029])
    assert.deepEqual(assess({ assessmentDate: year + '-06-01' }), {
      kind: 'unsupported',
      reason:
        '아직 지원하지 않는 기간입니다. 2027년 과세 일정만 확인할 수 있습니다.',
    });
});

test('2027년 모든 잔금일 중 6월 1일까지는 매수인이 재산세를 부담한다', () => {
  for (let d = 0; d < 365; d++) {
    const closingDate = new Date(Date.UTC(2027, 0, d + 1))
      .toISOString()
      .slice(0, 10);
    assert.equal(
      assess({ closingDate }).payer,
      d <= 151 ? 'buyer' : 'seller',
      closingDate
    );
  }
});

test('계약일만 알면 납세자를 유보하고 선등기는 잔금보다 먼저 반영한다', () => {
  const sale = { contractDate: '2027-04-10' };
  assert.equal(assess(sale).payer, 'unknown');
  assert.equal(
    assess({ ...sale, registrationDate: '2027-06-02' }).payer,
    'unknown'
  );
  assert.equal(
    assess({
      ...sale,
      registrationDate: '2027-06-01',
      closingDate: '2027-06-03',
    }).payer,
    'buyer'
  );
});

test('잘못된 날짜와 모순되는 매매 및 주택 자료로는 판정하지 않는다', () => {
  for (const fields of [
    { assessmentDate: '2027-06-02' },
    { closingDate: '2027-02-29' },
    { registrationDate: 'bad' },
    { contractDate: '2027-05-31', closingDate: '2027-05-30' },
    { contractDate: '2027-06-02', registrationDate: '2027-05-30' },
    { price: 0 },
    { homes: 1.5 },
    { resident: null },
    { residenceMonths: 700 },
    { age: -1 },
    { share: 0 },
    { share: 101 },
    { regulated: undefined },
    { priorTax: -1 },
  ])
    assert.equal(assess(fields).kind, 'invalid', JSON.stringify(fields));
});

test('비거주 지분 보유자도 전년도 세액 0원을 입력하면 누락 경고가 없다', () => {
  const result = assess({ resident: false, share: 33.3, priorTax: 0 });
  assert.equal(result.kind, 'schedule');
  assert.equal(result.reasons.length, 2);
});

test('매매일만 입력해도 주택 자료를 입력했을 때와 같은 납세자와 납기를 확인한다', () => {
  const sale = { assessmentDate: '2027-06-01', closingDate: '2027-06-02' };
  assert.deepEqual(calculateHoldingTax(sale), assess(sale));
});
