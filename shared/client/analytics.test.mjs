import assert from 'node:assert/strict';
import test from 'node:test';

import {
  SENSITIVE_QUERY_PARAM_KEYS,
  isForbiddenGaParamKey,
  sanitizeGaEventParams,
  stripSensitiveParamsFromCurrentUrl,
  stripSensitiveQueryParams,
  trackGaEvent,
} from './analytics.ts';

function installWindow(t, value) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'window', original);
    else delete globalThis.window;
  });
  Object.defineProperty(globalThis, 'window', { configurable: true, value });
}

test('trackGaEvent returns false without throwing when window or gtag is undefined', t => {
  assert.equal(
    trackGaEvent('home_stage_select', { stage_id: 'before-contract' }),
    false
  );

  installWindow(t, {});
  assert.equal(
    trackGaEvent('home_hero_calculate', { has_region: false }),
    false
  );
});

test('trackGaEvent forwards safe funnel event parameters to window.gtag', t => {
  const calls = [];
  installWindow(t, {
    gtag: (...args) => {
      calls.push(args);
    },
  });

  assert.equal(trackGaEvent('home_hero_calculate', { has_region: true }), true);
  assert.equal(
    trackGaEvent('home_hero_cta_click', {
      target_tool: 'home-buying-funds-calculator',
    }),
    true
  );
  assert.equal(
    trackGaEvent('home_stage_select', { stage_id: 'loan-and-balance' }),
    true
  );

  assert.deepEqual(calls, [
    ['event', 'home_hero_calculate', { has_region: true }],
    [
      'event',
      'home_hero_cta_click',
      { target_tool: 'home-buying-funds-calculator' },
    ],
    ['event', 'home_stage_select', { stage_id: 'loan-and-balance' }],
  ]);
});

test('trackGaEvent forwards blog funnel events and strips forbidden keys', t => {
  const calls = [];
  installWindow(t, {
    gtag: (...args) => {
      calls.push(args);
    },
  });

  assert.equal(
    trackGaEvent('blog_list_view', {
      list_type: 'all',
      category_slug: 'all',
      page: 1,
      experiment_variant: 'thumbnail_v1',
      viewport_group: 'desktop',
      amount: 1000,
      email: 'user@example.com',
    }),
    true
  );
  assert.equal(
    trackGaEvent('blog_card_view', {
      post_key: 'investment/housing-tax-deduction-changes-2027',
      category_slug: 'investment',
      list_type: 'all',
      page: 1,
      position: 1,
      experiment_variant: 'thumbnail_v1',
      thumbnail_kind: 'illustration',
      viewport_group: 'desktop',
      name: 'blocked',
    }),
    true
  );
  assert.equal(
    trackGaEvent('blog_card_click', {
      post_key: 'investment/housing-tax-deduction-changes-2027',
      category_slug: 'investment',
      list_type: 'all',
      page: 1,
      position: 1,
      experiment_variant: 'thumbnail_v1',
      thumbnail_kind: 'illustration',
      viewport_group: 'desktop',
    }),
    true
  );
  assert.equal(
    trackGaEvent('blog_post_read', {
      post_key: 'investment/housing-tax-deduction-changes-2027',
      category_slug: 'investment',
      list_type: 'all',
      page: 1,
      position: 1,
      experiment_variant: 'thumbnail_v1',
      thumbnail_kind: 'illustration',
      viewport_group: 'desktop',
    }),
    true
  );

  assert.deepEqual(calls, [
    [
      'event',
      'blog_list_view',
      {
        list_type: 'all',
        category_slug: 'all',
        page: 1,
        experiment_variant: 'thumbnail_v1',
        viewport_group: 'desktop',
      },
    ],
    [
      'event',
      'blog_card_view',
      {
        post_key: 'investment/housing-tax-deduction-changes-2027',
        category_slug: 'investment',
        list_type: 'all',
        page: 1,
        position: 1,
        experiment_variant: 'thumbnail_v1',
        thumbnail_kind: 'illustration',
        viewport_group: 'desktop',
      },
    ],
    [
      'event',
      'blog_card_click',
      {
        post_key: 'investment/housing-tax-deduction-changes-2027',
        category_slug: 'investment',
        list_type: 'all',
        page: 1,
        position: 1,
        experiment_variant: 'thumbnail_v1',
        thumbnail_kind: 'illustration',
        viewport_group: 'desktop',
      },
    ],
    [
      'event',
      'blog_post_read',
      {
        post_key: 'investment/housing-tax-deduction-changes-2027',
        category_slug: 'investment',
        list_type: 'all',
        page: 1,
        position: 1,
        experiment_variant: 'thumbnail_v1',
        thumbnail_kind: 'illustration',
        viewport_group: 'desktop',
      },
    ],
  ]);
});

test('trackGaEvent strips monetary and PII parameter keys before invoking gtag', t => {
  const calls = [];
  installWindow(t, {
    gtag: (...args) => {
      calls.push(args);
    },
  });

  const sent = trackGaEvent('home_hero_calculate', {
    has_region: true,
    amount: 500_000_000,
    price: 500_000_000,
    salePrice: 500_000_000,
    income: 80_000_000,
    loan: 300_000_000,
    debt: 50_000_000,
    cash: 200_000_000,
    annualIncome: 80_000_000,
    userEmail: 'test@example.com',
    address: '서울시 강남구',
  });

  assert.equal(sent, true);
  assert.deepEqual(calls, [
    ['event', 'home_hero_calculate', { has_region: true }],
  ]);
});

test('sanitizeGaEventParams returns undefined when all parameters are blocked or empty', () => {
  assert.equal(
    sanitizeGaEventParams({
      salePrice: 500_000_000,
      loanAmount: 300_000_000,
      currentCash: 100_000_000,
      taxAmount: 5_500_000,
    }),
    undefined
  );

  for (const key of [
    'amount',
    'price',
    'salePrice',
    'income',
    'loan',
    'debt',
    'cash',
    'phoneNumber',
    'userName',
  ]) {
    assert.equal(isForbiddenGaParamKey(key), true, `${key} should be blocked`);
  }

  for (const safeKey of [
    'has_region',
    'target_tool',
    'stage_id',
    'tool_id',
    'entry_source',
    'from_tool',
    'to_tool',
  ]) {
    assert.equal(
      isForbiddenGaParamKey(safeKey),
      false,
      `${safeKey} should be allowed`
    );
  }
});

test('SENSITIVE_QUERY_PARAM_KEYS covers DSR, Home Buying Funds, and Mortgage Limit sensitive keys', () => {
  const expectedKeys = [
    'income',
    'existingLoans',
    'newLoan',
    'calculated',
    'salePrice',
    'balconyExtensionFee',
    'optionFee',
    'loanAmount',
    'currentCash',
    'paidDownPayment',
    'paidOptionAmount',
    'paidInterimPayments',
    'standardPrice',
    'manualAcquisitionTax',
    'manualLocalEducationTax',
    'manualRuralSpecialTax',
    'manualRegistrationTax',
    'manualNationalHousingBond',
    'manualBrokerageFee',
    'manualLawyerFee',
    'manualManagementDeposit',
    'manualCleaningFee',
    'manualMovingFee',
    'manualInteriorFee',
    'manualDefenseFundAmount',
    'manualAcquisitionTaxRelief',
    'annualIncome',
    'overdraftLimit',
    'collateralValue',
    'seniorDebt',
    'principal',
    'deposit',
    'monthlyRent',
    'price',
    'amount',
    'monthly',
    'purchasePrice',
    'jeonse',
    'keep',
    'rent',
  ];

  for (const key of expectedKeys) {
    assert.equal(
      SENSITIVE_QUERY_PARAM_KEYS.includes(key),
      true,
      `${key} should be in SENSITIVE_QUERY_PARAM_KEYS`
    );
  }
});

test('stripSensitiveQueryParams removes sensitive keys while preserving non-sensitive params and hash', () => {
  const url =
    'https://www.zento.kr/tools/home-buying-funds-calculator?salePrice=850000000&loanAmount=400000000&currentCash=200000000&regionCode=11680&ownedHouseCount=1&isOver85m2=true&policy=2026-h2#summary';

  assert.equal(
    stripSensitiveQueryParams(url),
    'https://www.zento.kr/tools/home-buying-funds-calculator?regionCode=11680&ownedHouseCount=1&isOver85m2=true&policy=2026-h2#summary'
  );

  const allSensitiveUrl =
    'https://www.zento.kr/tools/dsr-calculator?income=70000000&existingLoans=abc&newLoan=def&calculated=true';
  assert.equal(
    stripSensitiveQueryParams(allSensitiveUrl),
    'https://www.zento.kr/tools/dsr-calculator'
  );

  for (const key of SENSITIVE_QUERY_PARAM_KEYS) {
    const result = stripSensitiveQueryParams(
      `https://www.zento.kr/tools/test?${key}=12345&policy=2026-h2`
    );
    assert.equal(
      result,
      'https://www.zento.kr/tools/test?policy=2026-h2',
      `${key} should be stripped`
    );
  }
});

test('stripSensitiveQueryParams handles relative URLs and falls back safely on invalid URLs', () => {
  assert.equal(
    stripSensitiveQueryParams(
      '/tools/dsr-calculator?income=50000000&policy=2026-h2#result'
    ),
    '/tools/dsr-calculator?policy=2026-h2#result'
  );

  assert.equal(
    stripSensitiveQueryParams('?salePrice=500000000&regionCode=11680'),
    '?regionCode=11680'
  );

  assert.equal(stripSensitiveQueryParams(''), '');
  assert.equal(stripSensitiveQueryParams('not a valid url'), 'not a valid url');
  assert.equal(
    stripSensitiveQueryParams('http://[invalid?income=50000000&policy=2026-h2'),
    'http://[invalid'
  );
  assert.equal(
    stripSensitiveQueryParams('/\\evil.example?income=50000000'),
    '/\\evil.example'
  );
});

test('stripSensitiveParamsFromCurrentUrl is a safe no-op on server or when no sensitive params exist', t => {
  assert.doesNotThrow(() => stripSensitiveParamsFromCurrentUrl());

  const replaceCalls = [];
  installWindow(t, {
    location: {
      href: 'https://www.zento.kr/tools/dsr-calculator?policy=2026-h2#top',
    },
    history: {
      state: { from: 'test' },
      replaceState: (...args) => {
        replaceCalls.push(args);
      },
    },
  });

  stripSensitiveParamsFromCurrentUrl();
  assert.deepEqual(replaceCalls, []);
});

test('stripSensitiveParamsFromCurrentUrl strips sensitive params via history.replaceState while keeping non-sensitive params and state', t => {
  const replaceCalls = [];
  const historyState = { scroll: 120 };
  installWindow(t, {
    location: {
      href: 'https://www.zento.kr/tools/dsr-calculator?income=80000000&calculated=true&policy=2026-h2#section',
    },
    history: {
      state: historyState,
      replaceState: (...args) => {
        replaceCalls.push(args);
      },
    },
  });

  stripSensitiveParamsFromCurrentUrl();
  assert.deepEqual(replaceCalls, [
    [historyState, '', '/tools/dsr-calculator?policy=2026-h2#section'],
  ]);
});

test('stripSensitiveParamsFromCurrentUrl supports custom keysToStrip and handles errors gracefully', t => {
  const replaceCalls = [];
  installWindow(t, {
    location: {
      href: 'https://www.zento.kr/tools/home-buying-funds-calculator?salePrice=500000000&customSecret=999&regionCode=11680',
    },
    history: {
      state: null,
      replaceState: (...args) => {
        replaceCalls.push(args);
      },
    },
  });

  stripSensitiveParamsFromCurrentUrl(['customSecret']);
  assert.deepEqual(replaceCalls, [
    [
      null,
      '',
      '/tools/home-buying-funds-calculator?salePrice=500000000&regionCode=11680',
    ],
  ]);

  installWindow(t, {
    location: { href: 'not-a-valid-url' },
    history: {
      replaceState: () => {
        throw new Error('blocked');
      },
    },
  });
  assert.doesNotThrow(() => stripSensitiveParamsFromCurrentUrl());
});
