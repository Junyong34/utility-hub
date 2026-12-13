import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateHoldingTax } from '../public.ts';
const unit = { price: 1_400_000_000, share: 100, urban: true };
const property = {
  units: [unit],
  singleHousehold: true,
  age: 70,
  holdingYears: 15,
};
const assess = (changes = {}, dates = {}) =>
  calculateHoldingTax({
    assessmentDate: '2026-06-01',
    property: { ...property, ...changes },
    ...dates,
  });
const schedule = fields =>
  calculateHoldingTax({ assessmentDate: '2027-06-01', ...fields });

test('14억 단독 1주택은 중복 재산세 차감 후 고령·장기보유 합계 80%까지 공제한다', () => {
  const { warnings, ...result } = assess();
  assert.deepEqual(result, {
    kind: 'calculated',
    assessmentDate: '2026-06-01',
    payer: 'unknown',
    deadlines: ['2026-07-31', '2026-09-30', '2026-12-15'],
    propertyBase: 630_000_000,
    propertyTax: 1_890_000,
    educationTax: 378_000,
    urbanTax: 882_000,
    comprehensiveBase: 120_000_000,
    doubleTaxCredit: 216_000,
    seniorCredit: 153_600,
    holdingCredit: 153_600,
    capCredit: 0,
    comprehensiveTax: 76_800,
    ruralTax: 15_360,
    total: 3_242_160,
    payments: [1_575_000, 1_575_000, 92_160],
  });
  assert.match(warnings.join(' '), /과세표준 상한/);
  assert.match(warnings.join(' '), /세부담 상한/);
});

test('단독 1주택 가격별 비율과 9억원까지 특례세율 및 12억원 공제 경계를 구분한다', () => {
  for (const [price, base, tax] of [
    [300_000_000, 129_000_000, 99_000],
    [600_000_000, 264_000_000, 348_000],
    [900_000_000, 405_000_000, 787_500],
    [1_200_000_000, 540_000_000, 1_530_000],
  ]) {
    const result = assess({ units: [{ ...unit, price, urban: false }] });
    assert.deepEqual(
      [
        result.propertyBase,
        result.propertyTax,
        result.urbanTax,
        result.comprehensiveTax,
      ],
      [base, tax, 0, 0]
    );
  }
  assert.ok(
    assess({ units: [{ ...unit, price: 900_010_000 }] }).propertyTax > 990_000
  );
});

test('직전 공시가격에 올해 비율을 적용한 금액에 올해 과표 5%를 더해 상한을 정한다', () => {
  const result = assess({
    units: [{ ...unit, price: 700_000_000, previousPrice: 500_000_000 }],
  });
  assert.equal(result.propertyBase, 240_750_000);
  assert.equal(result.propertyTax, 301_500);
});

test('전년도 총세액 상당액의 150%를 넘는 부분은 종부세에서만 차감한다', () => {
  const result = assess({ priorTax: 1_300_000 });
  assert.deepEqual(
    [result.capCredit, result.comprehensiveTax, result.ruralTax],
    [16_800, 60_000, 12_000]
  );
  assert.equal(assess({ priorTax: 1_000_000 }).comprehensiveTax, 0);
});

test('3주택은 집별 재산세를 산출한 후 합산 공시가에 다주택 세율을 적용한다', () => {
  const result = assess({
    singleHousehold: false,
    units: Array(3).fill({ ...unit, price: 1_000_000_000 }),
  });
  const credit = Math.floor((5_310_000 * 3_024_000) / 6_570_000);
  assert.deepEqual(
    [
      result.propertyTax,
      result.doubleTaxCredit,
      result.seniorCredit,
      result.holdingCredit,
      result.comprehensiveTax,
    ],
    [5_310_000, credit, 0, 0, 10_800_000 - credit]
  );
});

test('여러 채의 순서와 무관하게 세목 합계와 납기별 합계가 일치한다', () => {
  for (let i = 1; i <= 120; i++) {
    const units = [
      { ...unit, price: i * 43_987_321, urban: false },
      { ...unit, previousPrice: 1_210_000_000 },
    ];
    const result = assess({ singleHousehold: false, units });
    assert.deepEqual(
      result,
      assess({ singleHousehold: false, units: [...units].reverse() })
    );
    assert.equal(
      result.payments.reduce((a, b) => a + b),
      result.total
    );
    assert.equal(
      result.total,
      result.propertyTax +
        result.urbanTax +
        result.educationTax +
        result.comprehensiveTax +
        result.ruralTax
    );
    assert.ok(result.comprehensiveTax >= 0);
  }
});

test('공동명의와 모순되거나 누락된 자료에는 금액이 없다', () => {
  assert.equal(assess({ units: [{ ...unit, share: 50 }] }).kind, 'unsupported');
  for (const fields of [
    { units: [] },
    { units: [unit, unit] },
    { age: -1 },
    { holdingYears: 71 },
    { priorTax: -1 },
    { singleHousehold: null },
    ...[
      { price: 0 },
      { previousPrice: -1 },
      { urban: null },
      { share: 101 },
      { share: 0 },
    ].map(fields => ({ units: [{ ...unit, ...fields }] })),
  ])
    assert.equal(assess(fields).kind, 'invalid');
  assert.equal(
    calculateHoldingTax({ assessmentDate: '2026-06-01' }).kind,
    'invalid'
  );
});

test('2027년은 주택 자료가 있어도 세액 없이 주말 이월 납기만 안내한다', () => {
  const { reasons, ...result } = schedule({ property });
  assert.deepEqual(result, {
    kind: 'schedule',
    assessmentDate: '2027-06-01',
    payer: 'unknown',
    deadlines: ['2027-08-02', '2027-09-30', '2027-12-15'],
  });
  assert.match(reasons.join(' '), /재산세/);
  assert.match(reasons.join(' '), /종합부동산세/);
  assert.deepEqual(schedule({}), schedule({ property }));
});

test('정책이 없는 해는 다른 해의 세액이나 납기를 반환하지 않는다', () => {
  for (const year of [2025, 2028, 2029]) {
    const result = schedule({ assessmentDate: year + '-06-01', property });
    assert.equal(result.kind, 'unsupported');
    assert.equal('total' in result || 'deadlines' in result, false);
  }
});

test('2026년과 2027년 모두 6월 1일까지 잔금을 내면 매수인이 부담한다', () => {
  for (const year of [2026, 2027])
    for (let d = 0; d < 365; d++) {
      const closingDate = new Date(Date.UTC(year, 0, d + 1))
        .toISOString()
        .slice(0, 10);
      const result = calculateHoldingTax({
        assessmentDate: year + '-06-01',
        closingDate,
        property,
      });
      assert.equal(result.payer, d <= 151 ? 'buyer' : 'seller', closingDate);
    }
});

test('계약일만 알면 납세자를 유보하고 선등기는 잔금보다 먼저 반영한다', () => {
  const sale = { contractDate: '2027-04-10' };
  assert.equal(schedule(sale).payer, 'unknown');
  assert.equal(
    schedule({ ...sale, registrationDate: '2027-06-02' }).payer,
    'unknown'
  );
  assert.equal(
    schedule({
      ...sale,
      registrationDate: '2027-06-01',
      closingDate: '2027-06-03',
    }).payer,
    'buyer'
  );
});

test('잘못된 날짜나 계약보다 앞선 잔금 또는 등기일로 판정하지 않는다', () => {
  for (const fields of [
    { assessmentDate: '2027-06-02' },
    { closingDate: '2027-02-29' },
    { registrationDate: 'bad' },
    { contractDate: '2027-05-31', closingDate: '2027-05-30' },
    { contractDate: '2027-06-02', registrationDate: '2027-05-30' },
  ])
    assert.equal(schedule(fields).kind, 'invalid');
});

test('연령과 보유기간 경계는 각각 독립적으로 적용하며 두 공제는 80%를 넘지 않는다', () => {
  for (const [age, senior] of [
    [59, 0],
    [60, 20],
    [64, 20],
    [65, 30],
    [69, 30],
    [70, 40],
  ]) {
    for (const [holdingYears, holding] of [
      [4, 0],
      [5, 20],
      [9, 20],
      [10, 40],
      [14, 40],
      [15, 50],
    ]) {
      const result = assess({ age, holdingYears });
      assert.equal(
        result.comprehensiveTax,
        3_840 * (100 - Math.min(80, senior + holding))
      );
    }
  }
});

test('세대원 소유 주택이 있어 개인 소유 1채에 일반 기준을 적용하면 9억원만 공제한다', () => {
  const result = assess({ singleHousehold: false });
  assert.deepEqual(
    [
      result.propertyBase,
      result.comprehensiveBase,
      result.doubleTaxCredit,
      result.comprehensiveTax,
    ],
    [840_000_000, 300_000_000, 720_000, 780_000]
  );
});
