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

test('전세와 월세 중개보수는 아직 계산하지 않는다고 알려준다', () => {
  assert.deepEqual(
    [
      calculateBrokerageFee({ dealType: 'jeonse', amount: 300_000_000 }),
      calculateBrokerageFee({
        dealType: 'monthly',
        deposit: 50_000_000,
        monthlyRent: 1_000_000,
      }),
    ],
    [
      { status: 'not-implemented', dealType: 'jeonse' },
      { status: 'not-implemented', dealType: 'monthly' },
    ]
  );
});
