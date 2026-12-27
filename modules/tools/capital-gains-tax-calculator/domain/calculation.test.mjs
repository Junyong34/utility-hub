import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateCapitalGainsTax } from './calculation.ts';

const sale = {
  type: 'ordinary',
  bought: '2016-12-01',
  sold: '2026-12-01',
  purchase: 800000000,
  price: 1500000000,
  expenses: 20000000,
  residence: 5,
  homes: 1,
  regulatedAtPurchase: false,
  regulatedAtSale: false,
};
const estimate = changes => calculateCapitalGainsTax({ ...sale, ...changes });
const multi = { homes: 2, regulatedAtSale: true };

test('15억 원 1주택 매도 시 안분한 차익에 보유 10년과 거주 5년 공제를 적용한다', () => {
  assert.deepEqual(estimate({}), {
    kind: 'calculated',
    transitionApplied: false,
    years: 10,
    gain: 680000000,
    qualifies: true,
    exempt: false,
    assessable: 136000000,
    deductionRate: 60,
    deduction: 81600000,
    income: 54400000,
    basic: 2500000,
    taxable: 51900000,
    surcharge: 0,
    lowerSurcharge: null,
    shortRate: 0,
    tax: 6696000,
    local: 669600,
    total: 7365600,
    deadline: '2027-03-02',
  });
});
test('12억 원 이하 1주택은 취득 당시 조정지역과 거주 기간으로 비과세를 구분한다', () => {
  const house = {
    price: 1200000000,
    bought: '2017-08-03',
    regulatedAtPurchase: true,
    residence: 1,
  };
  assert.equal(estimate(house).assessable, 380000000);
  assert.equal(estimate({ ...house, residence: 2 }).total, 0);
  assert.equal(estimate({ ...house, bought: '2017-08-02' }).exempt, true);
  assert.equal(
    estimate({ ...house, regulatedAtPurchase: false, regulatedAtSale: true })
      .exempt,
    true
  );
});
test('다주택은 5월 9일까지 2년 이상 보유하면 중과하지 않고 이후에는 경과조치를 확인한다', () => {
  assert.equal(estimate({ ...multi, sold: '2026-05-09' }).deductionRate, 18);
  const next = { ...multi, sold: '2026-05-10' };
  assert.equal(estimate(next).kind, 'unsupported');
  assert.equal(estimate({ ...next, exception: 'none' }).surcharge, 20);
  assert.equal(
    estimate({
      ...next,
      exception: 'transition',
      transition: {
        contract: '2026-04-20',
        proof: 'standard',
        extended: false,
      },
    }).deductionRate,
    18
  );
  assert.equal(
    estimate({ ...multi, exception: 'transition' }).kind,
    'unsupported'
  );
  assert.equal(
    estimate({ ...multi, homes: 3, exception: 'none' }).deduction,
    0
  );
});
test('2026년 5월 10일 이후 중과된 주택은 현재 세액을 유지하고 2027년 신고 때의 낮은 중과율을 알린다', () => {
  const twoHomes = {
    ...multi,
    bought: '2021-10-01',
    purchase: 600000000,
    price: 900000000,
    residence: 0,
    exception: 'none',
  };
  const notice = changes => {
    const { total, lowerSurcharge } = estimate({ ...twoHomes, ...changes });
    return { total, lowerSurcharge };
  };

  assert.deepEqual(notice({ sold: '2026-11-20' }), {
    total: 155111000,
    lowerSurcharge: { rate: 5, dueIn2027: true },
  });
  assert.deepEqual(notice({ sold: '2026-11-20', homes: 3 }).lowerSurcharge, {
    rate: 10,
    dueIn2027: true,
  });
  // 10월 양도분까지는 예정신고 기한이 2026년 안에 끝난다.
  assert.deepEqual(notice({ sold: '2026-10-31' }).lowerSurcharge, {
    rate: 5,
    dueIn2027: false,
  });
  assert.deepEqual(notice({ sold: '2026-05-10' }).lowerSurcharge, {
    rate: 5,
    dueIn2027: false,
  });
});
test('중과가 세액을 정하지 않으면 2027년 신고 때의 낮은 중과율을 알리지 않는다', () => {
  const cases = {
    유예기간: { ...multi, sold: '2026-05-09' },
    비조정지역: { homes: 2 },
    경과조치: {
      ...multi,
      sold: '2026-07-01',
      exception: 'transition',
      transition: {
        contract: '2026-04-20',
        proof: 'standard',
        extended: false,
      },
    },
    양도차손: { ...multi, exception: 'none', price: 810000000 },
    단기세율: {
      ...multi,
      exception: 'none',
      bought: '2026-02-13',
      residence: 0,
      price: 900000000,
    },
  };
  for (const [name, changes] of Object.entries(cases)) {
    const result = estimate(changes);
    assert.equal(result.kind, 'calculated', name);
    assert.equal(result.lowerSurcharge, null, name);
  }
});
test('단기 보유 주택은 1년 경계로 세율이 바뀌고 중과세액이 더 크면 중과한다', () => {
  const quick = { bought: '2025-12-02', residence: 0 };
  assert.equal(estimate(quick).tax, 474250000);
  assert.equal(estimate({ ...quick, bought: '2025-12-01' }).tax, 406500000);
  assert.equal(
    estimate({
      ...quick,
      ...multi,
      homes: 3,
      exception: 'none',
      bought: '2025-12-01',
    }).tax,
    451860000
  );
});
test('지원 연도 경계와 특수 거래, 모순되는 입력은 금액 없이 안내한다', () => {
  assert.equal(estimate({ sold: '2026-12-31' }).deductionRate, 60);
  for (const changes of [
    { sold: '2028-01-01' },
    { sold: '2025-12-31' },
    { sold: '2026-02-29' },
    { residence: 11 },
    { purchase: 0 },
    { expenses: -1 },
    { homes: 0 },
    { regulatedAtSale: null },
    { bought: '2026-12-02' },
    ...[
      'temporary',
      'rights',
      'inherited',
      'joint',
      'rental',
      'debt',
      'other',
    ].map(type => ({ type })),
  ]) {
    const result = estimate(changes);
    assert.equal(result.kind, 'unsupported');
    assert.ok(!('total' in result));
  }
});
test('양도차손은 표시하되 과세표준과 세액은 음수가 되지 않는다', () => {
  const loss = estimate({ homes: 2, price: 810000000 });
  assert.equal(loss.gain, -10000000);
  assert.equal(loss.taxable, 0);
  assert.equal(loss.total, 0);
});

test('국세와 지방세의 10원 미만 끝수는 개별적으로 버린다', () => {
  const result = estimate({
    bought: '2026-02-13',
    residence: 0,
    price: 822500143,
  });
  assert.equal(result.tax, 100);
  assert.equal(result.local, 10);
  const other = estimate({
    bought: '2026-02-13',
    residence: 0,
    price: 822500142,
  });
  assert.equal(other.tax, 90);
  assert.equal(other.local, 0);
});

test('다주택 경과조치는 증빙과 계약일, 4개월·6개월 양도 기한을 모두 확인한다', () => {
  const transfer = (sold, transition) =>
    estimate({ ...multi, sold, exception: 'transition', transition });
  const early = { contract: '2026-03-15', proof: 'standard', extended: false };
  const late = { contract: '2026-06-30', proof: 'permit', extended: true };
  for (const [sold, terms, ok] of [
    ['2026-05-10', undefined, false],
    ['2026-07-15', early, true],
    ['2026-07-16', early, false],
    ['2026-07-16', { ...early, extended: true }, true],
    ['2026-09-09', { ...late, extended: false }, true],
    ['2026-09-10', { ...late, extended: false }, false],
    ['2026-11-09', late, true],
    ['2026-11-10', late, false],
    ['2026-09-01', { ...late, proof: 'standard' }, false],
    ['2026-06-01', late, false],
    ['2026-06-30', { ...early, proof: 'unknown' }, false],
  ]) {
    const result = transfer(sold, terms);
    if (ok) assert.equal(result.surcharge, 0, sold);
    else assert.equal(result.kind, 'unsupported', sold);
  }
});

test('고가주택의 차익과 장기보유공제는 각각 전체 금액에서 안분해 원 단위 중간 손실을 피한다', () => {
  // 15억 중 12억을 넘는 비율은 1/5, 보유 10년·거주 5년 공제율은 60%.
  for (let remainder = 0; remainder < 100; remainder++) {
    const gain = 680_000_000 + remainder;
    const result = estimate({ expenses: 20_000_000 - remainder });
    assert.deepEqual(
      [result.assessable, result.deduction],
      [Math.floor(gain / 5), Math.floor((gain * 3) / 25)]
    );
  }
});

test('2027년 양도분은 1주택과 비조정지역 다주택을 2026년과 같은 기준으로 계산한다', () => {
  const rows = [
    ['거주 5년 고가주택', {}],
    ['12억 원 이하 비과세', { price: 1_200_000_000, residence: 10 }],
    ['30억 원 초과 10년 거주', { price: 3_000_000_001, residence: 10 }],
    ['비조정지역 2주택', { homes: 2 }],
  ];
  for (const [name, changes] of rows) {
    const current = estimate(changes);
    const next = estimate({ ...changes, sold: '2027-01-01' });
    assert.equal(next.kind, 'calculated', name);
    assert.deepEqual(
      next,
      {
        ...current,
        deadline: next.exempt ? null : '2027-03-31',
      },
      name
    );
  }
});
test('2027년 양도분 중 시행령이 필요한 조정지역 다주택과 10년 거주 고가주택은 세액을 내지 않는다', () => {
  for (const changes of [
    { ...multi, exception: 'none' },
    { ...multi, homes: 3, exception: 'none' },
    { residence: 10 },
    { residence: 10, price: 3_000_000_000 },
  ]) {
    const result = estimate({ ...changes, sold: '2027-01-01' });
    assert.equal(result.kind, 'unsupported');
    assert.match(result.message, /시행령/);
  }
});
