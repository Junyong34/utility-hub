import assert from 'node:assert/strict';
import test from 'node:test';

import { evaluatePurchasePolicyLoans } from './calculation.ts';

const standardInput = {
  applicationDate: '2026-12-12',
  age: 34,
  maritalStatus: 'married',
  headType: 'head',
  childCount: 0,
  firstHome: false,
  newborn: false,
  annualIncome: 60_000_000,
  applicantIncome: null,
  netAssets: 511_000_000,
  householdHomes: 0,
  coupleHomes: 0,
  existingLoans: 'none',
  location: 'capital',
  floorArea: 85,
  assessedPrice: 500_000_000,
  hfHighestPrice: 500_000_000,
};

function evaluate(overrides = {}) {
  return evaluatePurchasePolicyLoans({ ...standardInput, ...overrides });
}

function statuses(report, productId, checks) {
  assert.equal(report.kind, 'evaluated');
  const product = report.products.find(product => product.id === productId);
  assert.ok(product);
  return checks.map(
    id => product.checks.find(check => check.id === id)?.status
  );
}

test('디딤돌 소득 판정은 일반·생애최초·신혼 한도의 1원 차이를 구분한다', () => {
  const cases = [
    [{}, 60_000_000],
    [{ firstHome: true }, 70_000_000],
    [{ childCount: 2 }, 70_000_000],
    [{ maritalStatus: 'newlywed', applicantIncome: 61_000_000 }, 85_000_000],
  ];
  for (const [family, ceiling] of cases) {
    for (const [offset, expected] of [
      [-1, 'met'],
      [0, 'met'],
      [1, 'unmet'],
    ]) {
      assert.deepEqual(
        statuses(
          evaluate({ ...family, annualIncome: ceiling + offset }),
          'didimdol',
          ['income']
        ),
        [expected]
      );
    }
  }
});

test('5억을 넘는 주택은 디딤돌 일반가구와 신혼가구에서 다르게 판정한다', () => {
  assert.deepEqual(
    [
      statuses(evaluate({ assessedPrice: 550_000_000 }), 'didimdol', [
        'price',
      ])[0],
      statuses(
        evaluate({ assessedPrice: 550_000_000, maritalStatus: 'newlywed' }),
        'didimdol',
        ['price']
      )[0],
    ],
    ['unmet', 'met']
  );
});

test('입력하지 않은 순자산은 기금 구입자금의 자산 요건을 충족한 것으로 보지 않는다', () => {
  const report = evaluate({ netAssets: null });
  assert.deepEqual(
    [
      statuses(report, 'didimdol', ['assets'])[0],
      statuses(report, 'newborn-didimdol', ['assets'])[0],
    ],
    ['needs-review', 'needs-review']
  );
});

test('소득이 0원이면 기금 구입자금의 소득 인정 여부를 확인한다', () => {
  const report = evaluate({ annualIncome: 0 });
  assert.deepEqual(
    [
      statuses(report, 'didimdol', ['income'])[0],
      statuses(report, 'newborn-didimdol', ['income'])[0],
    ],
    ['needs-review', 'needs-review']
  );
});

test('상품 순서는 조건 판정에 영향받지 않는다', () => {
  const expected = ['didimdol', 'newborn-didimdol', 'bogeumjari'];
  assert.deepEqual(
    evaluate().products.map(product => product.id),
    expected
  );
  assert.deepEqual(
    evaluate({ annualIncome: 130_000_000, newborn: true }).products.map(
      product => product.id
    ),
    expected
  );
});

test('30세 이상 미혼 단독세대주의 주택 평가액과 전용면적을 별도 판정한다', () => {
  const single = {
    age: 30,
    maritalStatus: 'unmarried',
    headType: 'single-head',
    assessedPrice: 300_000_000,
    floorArea: 61,
  };
  assert.deepEqual(
    statuses(evaluate(single), 'didimdol', ['head', 'price', 'area']),
    ['met', 'met', 'unmet']
  );
  assert.deepEqual(
    statuses(
      evaluate({ ...single, location: 'noncapital-rural' }),
      'didimdol',
      ['area']
    ),
    ['met']
  );
  assert.deepEqual(
    statuses(evaluate({ ...single, age: 29 }), 'didimdol', ['head']),
    ['needs-review']
  );
});

test('2026년 10월 19일부터 신혼 소득 특례에 디딤돌과 보금자리론의 신청인 소득 기준을 각각 적용한다', () => {
  const family = {
    maritalStatus: 'newlywed',
    annualIncome: 110_000_000,
    applicantIncome: 65_000_000,
  };
  const before = evaluate({ ...family, applicationDate: '2026-10-18' });
  const after = evaluate({ ...family, applicationDate: '2026-10-19' });
  assert.deepEqual(
    [
      statuses(before, 'bogeumjari', ['income'])[0],
      statuses(after, 'bogeumjari', ['income'])[0],
      statuses(after, 'didimdol', ['income'])[0],
    ],
    ['unmet', 'met', 'unmet']
  );
  assert.deepEqual(
    statuses(evaluate({ ...family, applicantIncome: 60_000_000 }), 'didimdol', [
      'income',
    ]),
    ['met']
  );
});

test('신생아 특례 맞벌이 소득 판정에는 합산과 각자 소득 기준을 함께 적용한다', () => {
  const family = { newborn: true, annualIncome: 200_000_000 };
  assert.deepEqual(
    [100_000_000, 69_999_999, null].map(
      applicantIncome =>
        statuses(evaluate({ ...family, applicantIncome }), 'newborn-didimdol', [
          'income',
        ])[0]
    ),
    ['met', 'unmet', 'needs-review']
  );
});

test('보금자리론의 주택 가격과 기존 주택 처분 조건은 별도로 판정한다', () => {
  assert.deepEqual(
    statuses(
      evaluate({ coupleHomes: 1, hfHighestPrice: 600_000_001 }),
      'bogeumjari',
      ['homes', 'price']
    ),
    ['needs-review', 'unmet']
  );
});

test('기금 구입자금의 순자산 상한은 2027년 1월 1일 접수분부터 5억 3,900만원으로 오른다', () => {
  for (const [applicationDate, netAssets, expected] of [
    ['2026-12-31', 511_000_000, 'met'],
    ['2026-12-31', 511_000_001, 'unmet'],
    ['2026-12-31', 520_000_000, 'unmet'],
    ['2027-01-01', 520_000_000, 'met'],
    ['2027-01-01', 539_000_000, 'met'],
    ['2027-01-01', 539_000_001, 'unmet'],
  ]) {
    const report = evaluate({ applicationDate, netAssets });
    for (const productId of ['didimdol', 'newborn-didimdol']) {
      assert.deepEqual(
        statuses(report, productId, ['assets']),
        [expected],
        `${productId} ${applicationDate} ${netAssets}`
      );
    }
  }
});

test('2027년 접수분의 보금자리론은 요건을 확인하기 전까지 판정하지 않는다', () => {
  const productAt = applicationDate =>
    evaluate({ applicationDate }).products.find(
      product => product.id === 'bogeumjari'
    );
  assert.equal(productAt('2026-12-31').kind, 'supported');
  assert.equal(productAt('2027-01-01').kind, 'unsupported');
});

test('지원하지 않는 신청 연도에는 상품 한도나 판정이 제공되지 않는다', () => {
  for (const applicationDate of ['2025-12-31', '2028-01-01']) {
    assert.deepEqual(evaluate({ applicationDate }), {
      kind: 'unsupported',
      reason: '2026년과 2027년 신규 신청 기준으로만 확인할 수 있어요.',
    });
  }
});
