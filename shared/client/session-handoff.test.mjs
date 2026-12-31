import assert from 'node:assert/strict';
import test from 'node:test';

import {
  clearAllHandoffs,
  clearHandoff,
  consumeHandoff,
  readHandoff,
  writeHandoff,
} from './session-handoff.ts';

const KEY = 'zento:loan-handoff:v1';
const PLANNER_KEY = 'zento:planner-handoff:v1';
const RENTAL_YIELD_KEY = 'zento:rental-yield-handoff:v1';
const FUNDS_KEY = 'zento:funds-handoff:v1';
const NOW = Date.UTC(2026, 11, 11, 3, 0, 0);
const THIRTY_MINUTES = 30 * 60 * 1000;

const LOAN = {
  id: 'existing-1',
  name: '보유 대출 1',
  loanType: 'mortgage',
  balance: 120_000_000,
  annualRate: 3.8,
  termMonths: 240,
  repaymentMethod: 'equal-payment',
  rateType: 'mixed',
  regionType: 'capital',
  introductoryPeriodMonths: 60,
};
const INCOME_ONLY = { annualIncome: 70_000_000, existingLoans: [LOAN] };
const FULL = {
  ...INCOME_ONLY,
  loanCommitment: 400_000_000,
  defenseFund: 55_000_000,
};

function createMemoryStorage({ quotaBytes = Infinity } = {}) {
  const items = new Map();

  return {
    getItem: key => items.get(key) ?? null,
    setItem(key, value) {
      if (value.length > quotaBytes) {
        throw new DOMException('quota exceeded', 'QuotaExceededError');
      }
      items.set(key, value);
    },
    removeItem: key => void items.delete(key),
  };
}

function installWindow(t, value) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'window', original);
    else delete globalThis.window;
  });
  Object.defineProperty(globalThis, 'window', { configurable: true, value });
}

function setupBrowser(t, options) {
  const sessionStorage = createMemoryStorage(options);
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  installWindow(t, { sessionStorage });
  return sessionStorage;
}

function storeEnvelope(storage, overrides) {
  storage.setItem(
    KEY,
    JSON.stringify({ version: 1, savedAt: NOW, value: FULL, ...overrides })
  );
}

test('임대수익률 전달에는 매매가와 취득 비용만 남고 같은 탭에서 한 번만 읽을 수 있다', t => {
  setupBrowser(t);
  const values = { purchasePrice: 300_000_000, acquisitionCosts: 6_675_000 };
  assert.equal(
    writeHandoff(RENTAL_YIELD_KEY, { ...values, annualIncome: 50_000_000 }),
    true
  );
  assert.deepEqual(consumeHandoff(RENTAL_YIELD_KEY), values);
  assert.equal(consumeHandoff(RENTAL_YIELD_KEY), null);
});

test('아파트 가격 전달은 지역과 가격만 남기고 잘못된 값은 버린다', t => {
  setupBrowser(t);
  const key = 'zento:apartment-price-handoff:v1';
  const value = { regionCode: '11500', maxPriceWon: 520_000_000 };

  assert.equal(writeHandoff(key, { ...value, heldCashWon: 1 }), true);
  assert.deepEqual(consumeHandoff(key), value);
  assert.equal(consumeHandoff(key), null);
  for (const broken of [
    { ...value, regionCode: '서울' },
    { ...value, maxPriceWon: 0 },
  ]) {
    writeHandoff(key, broken);
    assert.equal(consumeHandoff(key), null);
  }
});

test('planner v1은 일정 한 건을 저장하고 한 번만 소비할 수 있다', t => {
  setupBrowser(t);
  const value = {
    costs: [],
    schedule: {
      title: 'HUG 전세보증 신청 기한',
      dueDate: '2027-01-31',
      memo: '',
    },
  };
  assert.equal(writeHandoff(PLANNER_KEY, value), true);
  assert.deepEqual(consumeHandoff(PLANNER_KEY), value);
  assert.equal(consumeHandoff(PLANNER_KEY), null);
});

test('returns every written value when all four fields are known', t => {
  setupBrowser(t);

  assert.equal(writeHandoff(KEY, FULL), true);
  assert.deepEqual(readHandoff(KEY), FULL);
});

test('returns only income and loans when the limit fields are unknown', t => {
  setupBrowser(t);

  assert.equal(writeHandoff(KEY, INCOME_ONLY), true);
  assert.deepEqual(readHandoff(KEY), INCOME_ONLY);
});

test('drops earlier limit fields when a later write omits them', t => {
  setupBrowser(t);
  writeHandoff(KEY, FULL);
  writeHandoff(KEY, INCOME_ONLY);

  assert.deepEqual(readHandoff(KEY), INCOME_ONLY);
});

test('returns null when nothing was written', t => {
  setupBrowser(t);

  assert.equal(readHandoff(KEY), null);
});

test('returns the value when just under 30 minutes have passed', t => {
  setupBrowser(t);
  writeHandoff(KEY, FULL);
  t.mock.timers.setTime(NOW + THIRTY_MINUTES - 1);

  assert.deepEqual(readHandoff(KEY), FULL);
});

for (const elapsed of [THIRTY_MINUTES, THIRTY_MINUTES + 1]) {
  test(`returns null and removes the entry when ${elapsed}ms have passed`, t => {
    const storage = setupBrowser(t);
    writeHandoff(KEY, FULL);
    t.mock.timers.setTime(NOW + elapsed);

    assert.equal(readHandoff(KEY), null);
    assert.equal(storage.getItem(KEY), null);
  });
}

for (const raw of ['{broken', '', 'null', '[]', '42']) {
  test(`returns null and removes the entry when the stored text is ${JSON.stringify(raw)}`, t => {
    const storage = setupBrowser(t);
    storage.setItem(KEY, raw);

    assert.equal(readHandoff(KEY), null);
    assert.equal(storage.getItem(KEY), null);
  });
}

for (const [label, overrides] of [
  ['the schema version differs', { version: 2 }],
  ['the schema version is missing', { version: undefined }],
  ['the saved time is in the future', { savedAt: NOW + 1 }],
  ['the saved time is not a number', { savedAt: String(NOW) }],
  ['the saved time is missing', { savedAt: undefined }],
  ['the value is missing', { value: undefined }],
]) {
  test(`returns null when ${label}`, t => {
    const storage = setupBrowser(t);
    storeEnvelope(storage, overrides);

    assert.equal(readHandoff(KEY), null);
  });
}

for (const [label, value] of [
  ['income is missing', { existingLoans: [] }],
  ['income is a string', { ...FULL, annualIncome: '70000000' }],
  ['income is negative', { ...FULL, annualIncome: -1 }],
  ['loans are missing', { annualIncome: 1 }],
  ['loans are not a list', { ...FULL, existingLoans: {} }],
  ['a loan is null', { ...FULL, existingLoans: [null] }],
  [
    'a loan has an unknown type',
    { ...FULL, existingLoans: [{ ...LOAN, loanType: 'other' }] },
  ],
  [
    'a loan balance is a string',
    { ...FULL, existingLoans: [{ ...LOAN, balance: '1' }] },
  ],
  ['the commitment is null', { ...FULL, loanCommitment: null }],
  ['the defense fund is a string', { ...FULL, defenseFund: '0' }],
]) {
  test(`returns null when ${label}`, t => {
    const storage = setupBrowser(t);
    storeEnvelope(storage, { value });

    assert.equal(readHandoff(KEY), null);
  });
}

test('returns only known fields when stored data has extra ones', t => {
  const storage = setupBrowser(t);
  storeEnvelope(storage, {
    value: {
      ...FULL,
      extra: 'x',
      existingLoans: [{ ...LOAN, extra: 'x' }],
    },
  });

  assert.deepEqual(readHandoff(KEY), FULL);
});

test('reports failure and leaves no older value when a write is invalid', t => {
  setupBrowser(t);
  writeHandoff(KEY, FULL);

  assert.equal(writeHandoff(KEY, { ...FULL, annualIncome: NaN }), false);
  assert.equal(readHandoff(KEY), null);
});

test('reports failure and leaves no older value when the quota is exceeded', t => {
  setupBrowser(t, { quotaBytes: 1000 });
  writeHandoff(KEY, FULL);
  const tooLarge = { ...FULL, existingLoans: Array(50).fill(LOAN) };

  assert.equal(writeHandoff(KEY, tooLarge), false);
  assert.equal(readHandoff(KEY), null);
});

test('reports failure without throwing when storage access is blocked', t => {
  installWindow(t, {
    get sessionStorage() {
      throw new DOMException('blocked', 'SecurityError');
    },
  });

  assert.equal(writeHandoff(KEY, FULL), false);
  assert.equal(readHandoff(KEY), null);
});

test('stores nothing on a server whose runtime has a global sessionStorage', t => {
  const storage = createMemoryStorage();
  const original = Object.getOwnPropertyDescriptor(
    globalThis,
    'sessionStorage'
  );
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'sessionStorage', original);
    else delete globalThis.sessionStorage;
  });
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: storage,
  });

  assert.equal(typeof window, 'undefined');
  assert.equal(writeHandoff(KEY, FULL), false);
  assert.equal(readHandoff(KEY), null);
  assert.equal(consumeHandoff(KEY), null);
  assert.equal(storage.getItem(KEY), null);
});

const PLANNER_FULL = {
  acquisitionDate: '2026-12-20',
  registrationDate: '2026-12-24',
  acquisitionTaxSchedule: {
    title: '취득세 신고·납부 기한',
    dueDate: '2026-12-24',
    memo: '등기를 미루면 잔금일로부터 60일까지',
  },
  costs: [
    { label: '취득세', amount: 5_000_000 },
    { label: '중개보수(복비)', amount: 2_000_000, memo: '부가세 별도' },
  ],
};

test('consumeHandoff reads a valid planner handoff once and removes it from sessionStorage', t => {
  const storage = setupBrowser(t);

  assert.equal(writeHandoff(PLANNER_KEY, PLANNER_FULL), true);
  assert.deepEqual(readHandoff(PLANNER_KEY), PLANNER_FULL);
  assert.notEqual(storage.getItem(PLANNER_KEY), null);

  assert.deepEqual(consumeHandoff(PLANNER_KEY), PLANNER_FULL);
  assert.equal(storage.getItem(PLANNER_KEY), null);
  assert.equal(consumeHandoff(PLANNER_KEY), null);
  assert.equal(readHandoff(PLANNER_KEY), null);
});

test('consumeHandoff removes expired or malformed entries and returns null', t => {
  const storage = setupBrowser(t);
  writeHandoff(PLANNER_KEY, PLANNER_FULL);
  t.mock.timers.setTime(NOW + THIRTY_MINUTES);

  assert.equal(consumeHandoff(PLANNER_KEY), null);
  assert.equal(storage.getItem(PLANNER_KEY), null);

  storage.setItem(PLANNER_KEY, '{broken');
  assert.equal(consumeHandoff(PLANNER_KEY), null);
  assert.equal(storage.getItem(PLANNER_KEY), null);
});

for (const [label, value] of [
  ['costs is missing', { acquisitionDate: '2026-12-20' }],
  ['a cost label is empty', { costs: [{ label: '  ', amount: 1000 }] }],
  ['a cost amount is negative', { costs: [{ label: '취득세', amount: -1 }] }],
  [
    'acquisitionDate is not a valid ISO date',
    { ...PLANNER_FULL, acquisitionDate: '2026-02-30' },
  ],
  [
    'schedule dueDate is invalid',
    {
      ...PLANNER_FULL,
      acquisitionTaxSchedule: {
        title: '취득세',
        dueDate: '2026/12/20',
        memo: '메모',
      },
    },
  ],
]) {
  test(`planner handoff returns null when ${label}`, t => {
    const storage = setupBrowser(t);
    storage.setItem(
      PLANNER_KEY,
      JSON.stringify({ version: 1, savedAt: NOW, value })
    );

    assert.equal(readHandoff(PLANNER_KEY), null);
    assert.equal(storage.getItem(PLANNER_KEY), null);
  });
}

const FUNDS_FULL = {
  salePrice: 600_000_000,
  regionCode: '11680',
  isOver85m2: true,
  loanCommitment: 360_000_000,
  defenseFund: 55_000_000,
  hasDefenseFund: true,
  ownedHouseCount: 0,
  isFirstTime: true,
};

test('funds handoff round-trips full and partial payloads and strips unknown fields', t => {
  const storage = setupBrowser(t);

  assert.equal(writeHandoff(FUNDS_KEY, FUNDS_FULL), true);
  assert.deepEqual(readHandoff(FUNDS_KEY), FUNDS_FULL);

  assert.equal(writeHandoff(FUNDS_KEY, { salePrice: 450_000_000 }), true);
  assert.deepEqual(readHandoff(FUNDS_KEY), { salePrice: 450_000_000 });

  assert.equal(writeHandoff(FUNDS_KEY, {}), true);
  assert.deepEqual(readHandoff(FUNDS_KEY), {});

  storage.setItem(
    FUNDS_KEY,
    JSON.stringify({
      version: 1,
      savedAt: NOW,
      value: { ...FUNDS_FULL, extraField: 'ignored' },
    })
  );
  assert.deepEqual(readHandoff(FUNDS_KEY), FUNDS_FULL);
});

test('consumeHandoff reads a valid funds handoff once and removes it from sessionStorage', t => {
  const storage = setupBrowser(t);

  assert.equal(writeHandoff(FUNDS_KEY, FUNDS_FULL), true);
  assert.deepEqual(consumeHandoff(FUNDS_KEY), FUNDS_FULL);
  assert.equal(storage.getItem(FUNDS_KEY), null);
  assert.equal(consumeHandoff(FUNDS_KEY), null);
  assert.equal(readHandoff(FUNDS_KEY), null);
});

for (const [label, value] of [
  ['payload is null', null],
  ['payload is an array', []],
  ['salePrice is negative', { ...FUNDS_FULL, salePrice: -1 }],
  ['salePrice is not a number', { ...FUNDS_FULL, salePrice: '600000000' }],
  ['loanCommitment is negative', { ...FUNDS_FULL, loanCommitment: -100 }],
  ['defenseFund is null', { ...FUNDS_FULL, defenseFund: null }],
  ['regionCode is empty', { ...FUNDS_FULL, regionCode: '   ' }],
  ['regionCode is not a string', { ...FUNDS_FULL, regionCode: 11680 }],
  ['isOver85m2 is not a boolean', { ...FUNDS_FULL, isOver85m2: 'true' }],
  [
    'hasDefenseFund is not a boolean',
    { ...FUNDS_FULL, hasDefenseFund: 'true' },
  ],
  ['isFirstTime is not a boolean', { ...FUNDS_FULL, isFirstTime: 1 }],
  ['ownedHouseCount is negative', { ...FUNDS_FULL, ownedHouseCount: -1 }],
  ['ownedHouseCount is fractional', { ...FUNDS_FULL, ownedHouseCount: 1.5 }],
  ['ownedHouseCount is not a number', { ...FUNDS_FULL, ownedHouseCount: '0' }],
]) {
  test(`funds handoff returns null when ${label}`, t => {
    const storage = setupBrowser(t);
    storage.setItem(
      FUNDS_KEY,
      JSON.stringify({ version: 1, savedAt: NOW, value })
    );

    assert.equal(readHandoff(FUNDS_KEY), null);
    assert.equal(storage.getItem(FUNDS_KEY), null);
  });
}

test('writeHandoff rejects invalid funds handoff and clears previous value', t => {
  setupBrowser(t);
  assert.equal(writeHandoff(FUNDS_KEY, FUNDS_FULL), true);

  assert.equal(
    writeHandoff(FUNDS_KEY, { ...FUNDS_FULL, ownedHouseCount: 1.2 }),
    false
  );
  assert.equal(readHandoff(FUNDS_KEY), null);
});

test('clearHandoff와 clearAllHandoffs는 등록된 전달 대기값만 제거하고 다른 키를 보존한다', t => {
  const storage = setupBrowser(t);
  storage.setItem('unrelated-session-key', 'keep-me');

  assert.equal(writeHandoff(KEY, FULL), true);
  assert.equal(writeHandoff(FUNDS_KEY, { salePrice: 500_000_000 }), true);
  assert.equal(clearHandoff(FUNDS_KEY), true);
  assert.equal(readHandoff(FUNDS_KEY), null);
  assert.deepEqual(readHandoff(KEY), FULL);

  assert.equal(
    writeHandoff(RENTAL_YIELD_KEY, {
      purchasePrice: 400_000_000,
      acquisitionCosts: 8_000_000,
    }),
    true
  );
  assert.equal(clearAllHandoffs(), true);
  assert.equal(readHandoff(KEY), null);
  assert.equal(readHandoff(RENTAL_YIELD_KEY), null);
  assert.equal(storage.getItem('unrelated-session-key'), 'keep-me');
});

test('clearHandoff와 clearAllHandoffs는 저장소 접근이 차단되면 false를 반환한다', t => {
  installWindow(t, {
    sessionStorage: {
      removeItem: () => {
        throw new Error('blocked');
      },
    },
  });

  assert.equal(clearHandoff(KEY), false);
  assert.equal(clearAllHandoffs(), false);
});

const APARTMENT_REPORT_KEY = 'zento:apartment-report-handoff:v1';
const APARTMENT_REPORT_FULL = {
  complexName: '송도 센트럴파크 1차',
  address: '인천광역시 연수구 컨벤시아대로 160',
  regionCode: '28185',
  exclusiveAreaM2: 84.9,
  purchasePriceWon: 600_000_000,
  priceSourceLabel: '최근 실거래가 (2026-11)',
  priceModified: false,
  isSampleData: true,
  estimatedMonthlyManagementFeeWon: 245_000,
  managementFeeReferenceMonth: '2026-10',
  managementFeeStatus: 'fresh',
  ownedHouseCount: 0,
  isFirstTime: false,
  acquisitionTaxReliefType: 'none',
  desiredLoanWon: 400_000_000,
  annualRate: 4.0,
  termMonths: 360,
  repaymentMethod: 'equal-payment',
};

test('apartment report handoff keeps the budget the user entered and strips unknown personal fields', t => {
  const storage = setupBrowser(t);
  const withBudget = {
    ...APARTMENT_REPORT_FULL,
    heldCashWon: 230_000_000,
    annualIncomeWon: 90_000_000,
  };

  assert.equal(
    writeHandoff(APARTMENT_REPORT_KEY, {
      ...withBudget,
      spouseIncome: 40_000_000,
    }),
    true
  );
  assert.deepEqual(consumeHandoff(APARTMENT_REPORT_KEY), withBudget);
  assert.equal(consumeHandoff(APARTMENT_REPORT_KEY), null);

  assert.equal(writeHandoff(APARTMENT_REPORT_KEY, APARTMENT_REPORT_FULL), true);
  assert.equal(clearAllHandoffs(), true);
  assert.equal(storage.getItem(APARTMENT_REPORT_KEY), null);
});

test('apartment report handoff preserves acquisitionTaxReliefType across none, first-time, newborn and rejects invalid types', t => {
  const storage = setupBrowser(t);

  for (const reliefType of ['none', 'first-time', 'newborn']) {
    const payload = {
      ...APARTMENT_REPORT_FULL,
      acquisitionTaxReliefType: reliefType,
      isFirstTime: reliefType === 'first-time',
    };
    assert.equal(writeHandoff(APARTMENT_REPORT_KEY, payload), true);
    assert.deepEqual(consumeHandoff(APARTMENT_REPORT_KEY), payload);
  }

  // 구형 포맷(acquisitionTaxReliefType 없이 isFirstTime만 전달)도 호환된다
  const legacyPayload = { ...APARTMENT_REPORT_FULL, isFirstTime: true };
  delete legacyPayload.acquisitionTaxReliefType;
  assert.equal(writeHandoff(APARTMENT_REPORT_KEY, legacyPayload), true);
  assert.deepEqual(consumeHandoff(APARTMENT_REPORT_KEY), legacyPayload);

  // 허용되지 않은 감면 유형은 거부한다
  assert.equal(
    writeHandoff(APARTMENT_REPORT_KEY, {
      ...APARTMENT_REPORT_FULL,
      acquisitionTaxReliefType: 'invalid-relief',
    }),
    false
  );
  assert.equal(storage.getItem(APARTMENT_REPORT_KEY), null);
});

test('apartment report handoff rejects invalid regionCode or purchasePriceWon', t => {
  setupBrowser(t);
  assert.equal(
    writeHandoff(APARTMENT_REPORT_KEY, {
      ...APARTMENT_REPORT_FULL,
      regionCode: '   ',
    }),
    false
  );
  assert.equal(
    writeHandoff(APARTMENT_REPORT_KEY, {
      ...APARTMENT_REPORT_FULL,
      purchasePriceWon: -100,
    }),
    false
  );
});

test('임대수익률에는 매입 비용과 함께 선택한 시군구 코드만 전달한다', t => {
  setupBrowser(t);
  const costs = { purchasePrice: 500_000_000, acquisitionCosts: 7_500_000 };
  const selected = { ...costs, regionCode: '11500' };
  writeHandoff(RENTAL_YIELD_KEY, { ...selected, address: '세부 주소' });
  assert.deepEqual(consumeHandoff(RENTAL_YIELD_KEY), selected);
  writeHandoff(RENTAL_YIELD_KEY, { ...costs, regionCode: '잘못된 지역' });
  assert.deepEqual(consumeHandoff(RENTAL_YIELD_KEY), costs);
});

test('허가 전 완납을 표시하면 주택 구입 비용에 날짜와 예외를 함께 넘긴다', t => {
  setupBrowser(t);
  const value = {
    salePrice: 400000000,
    paidBeforeLandPermit: true,
    acquisitionDate: '2026-12-18',
    registrationDate: '2027-01-05',
  };
  assert.ok(writeHandoff(FUNDS_KEY, value));
  assert.deepEqual(consumeHandoff(FUNDS_KEY), value);
  assert.equal(
    writeHandoff(FUNDS_KEY, { ...value, acquisitionDate: '2026-02-30' }),
    false
  );
});

test('아파트 예산은 같은 탭에서 한 번만 읽으며 부채 유무를 추정하지 않는다', t => {
  setupBrowser(t);
  const key = 'zento:affordable-budget-handoff:v1';
  const value = {
    regionCode: '11500',
    heldCashWon: 300_000_000,
    annualIncomeWon: 60_000_000,
    buyer: 'no-house',
  };
  assert.equal(writeHandoff(key, { ...value, debt: 'none' }), true);
  assert.deepEqual(consumeHandoff(key), value);
  assert.equal(consumeHandoff(key), null);
  assert.equal(writeHandoff(key, { ...value, annualIncomeWon: -1 }), false);
});

test('loan schedule handoff allows 0% rate, rejects invalid values, expires, and consumes once', t => {
  const storage = setupBrowser(t);
  const key = 'zento:loan-schedule-handoff:v1';
  const zeroRate = {
    principal: 300_000_000,
    annualRate: 0,
    termMonths: 360,
    repaymentMethod: 'equal-payment',
  };

  assert.equal(writeHandoff(key, { ...zeroRate, extra: 'x' }), true);
  assert.deepEqual(consumeHandoff(key), zeroRate);
  assert.equal(consumeHandoff(key), null);

  for (const invalid of [
    { ...zeroRate, principal: 0 },
    { ...zeroRate, principal: 100.5 },
    { ...zeroRate, annualRate: -0.1 },
    { ...zeroRate, annualRate: 100.1 },
    { ...zeroRate, termMonths: 0 },
    { ...zeroRate, termMonths: 601 },
    { ...zeroRate, termMonths: 12.5 },
    { ...zeroRate, repaymentMethod: 'invalid' },
  ]) {
    assert.equal(writeHandoff(key, invalid), false);
    assert.equal(storage.getItem(key), null);
  }

  assert.equal(writeHandoff(key, zeroRate), true);
  t.mock.timers.setTime(NOW + THIRTY_MINUTES);
  assert.equal(consumeHandoff(key), null);
  assert.equal(storage.getItem(key), null);
});
