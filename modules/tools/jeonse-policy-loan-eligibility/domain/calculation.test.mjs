import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateJeonsePolicyLoans } from './calculation.ts';

const base = {
  applicationDate: '2026-10-19',
  age: 28,
  headType: 'head',
  maritalStatus: 'married',
  childCount: 0,
  recentChild: false,
  relocationSupport: false,
  annualIncome: 50_000_000,
  applicantIncome: null,
  applicantIsTenant: null,
  netAssets: 345_000_000,
  householdHomes: 0,
  existingLoans: 'none',
  region: 'capital',
  ruralHousing: false,
  floorArea: 85,
  deposit: 300_000_000,
  leasePaid: true,
  lease: { kind: 'new', balanceDate: '2026-09-01', moveInDate: '2026-08-10' },
};

function product(id, overrides = {}) {
  const report = evaluateJeonsePolicyLoans({ ...base, ...overrides });
  assert.equal(report.kind, 'evaluated');
  const found = report.products.find(item => item.id === id);
  assert.ok(found);
  return found;
}

function status(id, checkId, overrides = {}) {
  const check = product(id, overrides).checks.find(item => item.id === checkId);
  assert.ok(check);
  return check.status;
}

test('임차보증금이 가구 유형과 지역 상한을 넘으면 보증금 조건을 충족하지 못한다', () => {
  for (const [overrides, cap] of [
    [{}, 300_000_000],
    [{ region: 'noncapital' }, 200_000_000],
    [{ maritalStatus: 'newlywed' }, 400_000_000],
    [{ region: 'noncapital', childCount: 2 }, 300_000_000],
  ]) {
    assert.equal(
      status('standard', 'deposit', { ...overrides, deposit: cap }),
      'met'
    );
    assert.equal(
      status('standard', 'deposit', { ...overrides, deposit: cap + 1 }),
      'unmet'
    );
  }
});

test('전세대출 또는 주담대를 이용 중이면 중복 제한에 걸리고 공식 예외는 기관 확인을 안내한다', () => {
  for (const entry of evaluateJeonsePolicyLoans({
    ...base,
    existingLoans: 'existing',
  }).products) {
    assert.equal(
      entry.checks.find(item => item.id === 'existing-loans')?.status,
      'unmet'
    );
  }
  assert.equal(
    status('newlywed', 'existing-loans', {
      existingLoans: 'possible-exception',
    }),
    'needs-review'
  );
});

test('신규 신청의 마감일은 두 날짜 중 빠른 날의 3개월 후이고 갱신은 갱신일로 계산한다', () => {
  const earlier = evaluateJeonsePolicyLoans(base);
  assert.deepEqual(earlier.deadline, { kind: 'confirmed', date: '2026-11-10' });
  assert.equal(
    status('standard', 'deadline', { applicationDate: '2026-11-10' }),
    'met'
  );
  assert.equal(
    status('standard', 'deadline', { applicationDate: '2026-11-11' }),
    'unmet'
  );
  const reversed = evaluateJeonsePolicyLoans({
    ...base,
    lease: { kind: 'new', balanceDate: '2026-08-10', moveInDate: '2026-09-01' },
  });
  assert.deepEqual(reversed.deadline, earlier.deadline);
  const renewal = evaluateJeonsePolicyLoans({
    ...base,
    lease: { kind: 'renewal', renewalDate: '2026-03-31' },
  });
  assert.deepEqual(renewal.deadline, { kind: 'confirmed', date: '2026-06-30' });
});

test('계약 날짜 하나만 알면 예상 상한만 표시하고 기한 경과 여부는 확정하지 않는다', () => {
  const lease = { kind: 'new', balanceDate: '2026-08-10', moveInDate: null };
  const report = evaluateJeonsePolicyLoans({ ...base, lease });
  assert.deepEqual(report.deadline, {
    kind: 'provisional',
    date: '2026-11-10',
  });
  assert.equal(status('standard', 'deadline', { lease }), 'needs-review');
  assert.equal(
    evaluateJeonsePolicyLoans({
      ...base,
      lease: { ...lease, balanceDate: '2026-02-30' },
    }).deadline.kind,
    'unknown'
  );
});

test('신혼 전용 소득 예외는 시행일과 신청인 소득 및 계약상 임차인 요건을 확인한다', () => {
  const family = {
    maritalStatus: 'newlywed',
    annualIncome: 120_000_000,
    applicantIncome: 50_000_000,
    applicantIsTenant: true,
  };
  assert.equal(
    status('newlywed', 'income', { ...family, applicationDate: '2026-10-18' }),
    'unmet'
  );
  assert.equal(status('newlywed', 'income', family), 'met');
  assert.equal(
    status('newlywed', 'income', { ...family, applicantIsTenant: null }),
    'needs-review'
  );
  assert.equal(
    status('newlywed', 'income', { ...family, applicantIncome: 50_000_001 }),
    'unmet'
  );
  assert.equal(status('standard', 'income', family), 'unmet');
});

test('청년 전용은 일반 면적과 25세 미만 단독세대주 면적을 각각 적용한다', () => {
  const household = {
    age: 24,
    headType: 'single-head',
    region: 'noncapital',
    ruralHousing: true,
  };
  assert.equal(status('youth', 'area', { ...household, floorArea: 60 }), 'met');
  assert.equal(
    status('youth', 'area', { ...household, floorArea: 60.01 }),
    'unmet'
  );
  assert.equal(
    status('youth', 'area', { ...household, age: 25, floorArea: 90 }),
    'unmet'
  );
  assert.equal(
    status('standard', 'area', { ...household, floorArea: 90 }),
    'met'
  );
  assert.equal(status('youth', 'age', { age: 37 }), 'needs-review');
  assert.equal(status('youth', 'age', { age: 40 }), 'unmet');
});

test('신생아 특례에서 1억 3천만원을 넘으면 두 사람의 소득을 확인한다', () => {
  const household = { recentChild: true, annualIncome: 200_000_000 };
  assert.equal(status('newborn', 'income', household), 'needs-review');
  assert.equal(
    status('newborn', 'income', { ...household, applicantIncome: 130_000_000 }),
    'met'
  );
  assert.equal(
    status('newborn', 'income', { ...household, applicantIncome: 130_000_001 }),
    'unmet'
  );
  assert.equal(
    status('newborn', 'income', { ...household, maritalStatus: 'unmarried' }),
    'needs-review'
  );
});

test('정보가 빠진 조건을 충족으로 표시하지 않고 상품은 고정 순서로 제공한다', () => {
  const expected = ['standard', 'youth', 'newlywed', 'newborn'];
  for (const overrides of [
    {},
    { maritalStatus: null, childCount: null, region: null, netAssets: null },
  ]) {
    const report = evaluateJeonsePolicyLoans({ ...base, ...overrides });
    assert.deepEqual(
      report.products.map(item => item.id),
      expected
    );
  }
  assert.equal(
    status('standard', 'assets', { netAssets: null }),
    'needs-review'
  );
  assert.equal(
    status('standard', 'deposit', {
      maritalStatus: null,
      childCount: null,
      deposit: 350_000_000,
    }),
    'needs-review'
  );
});

test('지원하지 않는 신청일에는 판정을 제공하지 않는다', () => {
  for (const applicationDate of ['', '2025-12-31', '2028-01-01']) {
    assert.equal(
      evaluateJeonsePolicyLoans({ ...base, applicationDate }).kind,
      'unsupported'
    );
  }
});

test('전월세자금의 순자산 상한은 2027년 1월 1일 접수분부터 3억 7,400만원으로 오른다', () => {
  const family = { recentChild: true };
  for (const [applicationDate, netAssets, expected] of [
    ['2026-12-31', 345_000_000, 'met'],
    ['2026-12-31', 345_000_001, 'unmet'],
    ['2026-12-31', 360_000_000, 'unmet'],
    ['2027-01-01', 360_000_000, 'met'],
    ['2027-01-01', 374_000_000, 'met'],
    ['2027-01-01', 374_000_001, 'unmet'],
  ]) {
    for (const productId of ['standard', 'youth', 'newlywed', 'newborn']) {
      assert.equal(
        status(productId, 'assets', { ...family, applicationDate, netAssets }),
        expected,
        `${productId} ${applicationDate} ${netAssets}`
      );
    }
  }
});
