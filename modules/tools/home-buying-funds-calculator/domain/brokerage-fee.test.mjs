import assert from 'node:assert/strict';
import test from 'node:test';

import { calculateBrokerageFee } from '../public.ts';

function saleFee(amount) {
  return calculateBrokerageFee({ dealType: 'sale', amount });
}

// 요율·한도 출처는 presets.ts의 BROKERAGE_FEE_RATES 주석(서울시 조례 별표1)을 따른다.
test('매매 중개보수는 구간 경계에서 적용 요율과 한도액을 함께 알려준다', () => {
  const cases = [
    [49_999_999, 250_000, 6, 250_000],
    [50_000_000, 250_000, 5, 800_000],
    [199_999_999, 800_000, 5, 800_000],
    [200_000_000, 800_000, 4, null],
    [899_999_999, 3_599_999, 4, null],
    [900_000_000, 4_500_000, 5, null],
    [1_199_999_999, 5_999_999, 5, null],
    [1_200_000_000, 7_200_000, 6, null],
    [1_499_999_999, 8_999_999, 6, null],
    [1_500_000_000, 10_500_000, 7, null],
  ];

  assert.deepEqual(
    cases.map(([amount]) => saleFee(amount)),
    cases.map(([baseAmount, fee, ratePerMille, limit]) => ({
      status: 'ok',
      fee,
      baseAmount,
      ratePerMille,
      limit,
    }))
  );
});

test('매매 중개보수는 계산액이 한도액보다 작으면 계산액을 그대로 쓴다', () => {
  assert.equal(saleFee(40_000_000).fee, 240_000);
});

test('매매가가 0원이면 중개보수는 0원이다', () => {
  assert.equal(saleFee(0).fee, 0);
});

// 값을 객체로 바꾸기 전 함수의 결과를 고정한다. 입력 검증은 호출하는 도구가 맡는다.
test('매매가가 음수이면 첫 구간 요율을 그대로 곱한 음수를 돌려준다', () => {
  assert.equal(saleFee(-1_000_000).fee, -6_000);
});

test('매매가가 숫자가 아니거나 무한대이면 요율 없이 0원을 돌려준다', () => {
  assert.deepEqual(
    [Number.NaN, Number.POSITIVE_INFINITY].map(saleFee),
    [Number.NaN, Number.POSITIVE_INFINITY].map(baseAmount => ({
      status: 'ok',
      fee: 0,
      baseAmount,
      ratePerMille: 0,
      limit: null,
    }))
  );
});

// 임대차 요율·한도·월세 환산 출처:
// - 「공인중개사법 시행규칙」 [별표 1] 제2호 임대차 등 (2026-12-11 확인)
// - 「서울특별시 주택 중개보수 등에 관한 조례」 (2026-12-11 확인)
test('전세 중개보수는 구간 경계(5천만·1억·6억·12억·15억)에서 적용 요율과 한도액을 따른다', () => {
  const cases = [
    [30_000_000, 150_000, 5, 200_000],
    [49_999_999, 200_000, 5, 200_000],
    [50_000_000, 200_000, 4, 300_000],
    [70_000_000, 280_000, 4, 300_000],
    [99_999_999, 300_000, 4, 300_000],
    [100_000_000, 300_000, 3, null],
    [300_000_000, 900_000, 3, null],
    [599_999_999, 1_799_999, 3, null],
    [600_000_000, 2_400_000, 4, null],
    [1_199_999_999, 4_799_999, 4, null],
    [1_200_000_000, 6_000_000, 5, null],
    [1_499_999_999, 7_499_999, 5, null],
    [1_500_000_000, 9_000_000, 6, null],
  ];

  assert.deepEqual(
    cases.map(([amount]) =>
      calculateBrokerageFee({ dealType: 'jeonse', amount })
    ),
    cases.map(([baseAmount, fee, ratePerMille, limit]) => ({
      status: 'ok',
      fee,
      baseAmount,
      ratePerMille,
      limit,
    }))
  );
});

test('월세 중개보수는 보증금+월세×100이 5천만원 미만이면 ×70, 이상이면 ×100으로 환산해 계산한다', () => {
  assert.deepEqual(
    [
      // 1,000만 + 39.9999만×100 = 4,999.99만 (< 5,000만) → ×70 = 3,799.993만
      calculateBrokerageFee({
        dealType: 'monthly',
        deposit: 10_000_000,
        monthlyRent: 399_999,
      }),
      // 3,000만 + 19.9999만×100 = 4,999.99만 (< 5,000만) → ×70 = 4,399.993만 (계산액 219,999원 → 한도 20만원)
      calculateBrokerageFee({
        dealType: 'monthly',
        deposit: 30_000_000,
        monthlyRent: 199_999,
      }),
      // 1,000만 + 40만×100 = 5,000만 (이상) → ×100 = 5,000만 (0.4% = 20만원)
      calculateBrokerageFee({
        dealType: 'monthly',
        deposit: 10_000_000,
        monthlyRent: 400_000,
      }),
      // 5,000만 + 100만×100 = 1억 5,000만 (0.3% = 45만원)
      calculateBrokerageFee({
        dealType: 'monthly',
        deposit: 50_000_000,
        monthlyRent: 1_000_000,
      }),
      // 5억 + 200만×100 = 7억 (0.4% = 280만원)
      calculateBrokerageFee({
        dealType: 'monthly',
        deposit: 500_000_000,
        monthlyRent: 2_000_000,
      }),
    ],
    [
      {
        status: 'ok',
        fee: 189_999,
        baseAmount: 37_999_930,
        ratePerMille: 5,
        limit: 200_000,
      },
      {
        status: 'ok',
        fee: 200_000,
        baseAmount: 43_999_930,
        ratePerMille: 5,
        limit: 200_000,
      },
      {
        status: 'ok',
        fee: 200_000,
        baseAmount: 50_000_000,
        ratePerMille: 4,
        limit: 300_000,
      },
      {
        status: 'ok',
        fee: 450_000,
        baseAmount: 150_000_000,
        ratePerMille: 3,
        limit: null,
      },
      {
        status: 'ok',
        fee: 2_800_000,
        baseAmount: 700_000_000,
        ratePerMille: 4,
        limit: null,
      },
    ]
  );
});

test('임대차 입력이 숫자가 아니거나 무한대이면 요율 없이 0원을 돌려준다', () => {
  assert.deepEqual(
    [
      calculateBrokerageFee({ dealType: 'jeonse', amount: Number.NaN }),
      calculateBrokerageFee({
        dealType: 'monthly',
        deposit: 10_000_000,
        monthlyRent: Number.POSITIVE_INFINITY,
      }),
    ],
    [
      {
        status: 'ok',
        fee: 0,
        baseAmount: Number.NaN,
        ratePerMille: 0,
        limit: null,
      },
      {
        status: 'ok',
        fee: 0,
        baseAmount: Number.POSITIVE_INFINITY,
        ratePerMille: 0,
        limit: null,
      },
    ]
  );
});
