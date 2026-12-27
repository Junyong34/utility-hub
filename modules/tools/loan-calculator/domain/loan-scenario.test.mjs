import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyLoanScenario,
  clampLoanTerm,
  getLoanScenarioBounds,
} from '../public.ts';

test('처음 조건에서 금리는 2%p, 기간은 10년까지 바꿀 수 있다', () => {
  assert.deepEqual(getLoanScenarioBounds({ annualRate: 4.5, months: 360 }), {
    rateTenths: { min: -20, max: 20 },
    years: { min: -10, max: 10 },
  });
});

test('바꿀 수 있는 범위는 금리 0~100%와 기간 1~50년을 넘지 않는다', () => {
  assert.deepEqual(getLoanScenarioBounds({ annualRate: 0.35, months: 588 }), {
    rateTenths: { min: -3, max: 20 },
    years: { min: -10, max: 1 },
  });
  assert.deepEqual(getLoanScenarioBounds({ annualRate: 0, months: 23 }), {
    rateTenths: { min: 0, max: 20 },
    years: { min: 0, max: 10 },
  });
  assert.deepEqual(getLoanScenarioBounds({ annualRate: 99.9, months: 6 }), {
    rateTenths: { min: -20, max: 1 },
    years: { min: 0, max: 10 },
  });
});

test('바꾼 금리와 기간을 처음 조건에 더하고 소수 오차를 남기지 않는다', () => {
  assert.deepEqual(
    applyLoanScenario(
      { annualRate: 4.35, months: 359 },
      { rateTenths: 3, years: -2 }
    ),
    { annualRate: 4.65, months: 335 }
  );
});

test('직접 입력한 기간은 50년과 600개월을 넘지 않는다', () => {
  assert.deepEqual(
    [
      clampLoanTerm(51, 'year'),
      clampLoanTerm(601, 'month'),
      clampLoanTerm(-1, 'year'),
      clampLoanTerm(30.4, 'year'),
    ],
    [50, 600, 0, 30]
  );
});
