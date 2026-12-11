import assert from 'node:assert/strict';
import test from 'node:test';

import { evaluateHugGuarantee } from './calculation.ts';

const sample = {
  isCapitalArea: true,
  housingType: 'apartment',
  valuation: { kind: 'market', amount: 100_000_000 },
  deposit: 90_000_000,
  monthlyRent: 0,
  seniorLien: 0,
  priorityTenantDeposits: null,
  additionalTenantDeposits: null,
  otherContractsVerified: false,
  contract: {
    kind: 'new',
    balanceDate: '2026-08-01',
    moveInDate: '2026-08-01',
    signedDate: '2026-07-01',
  },
  startDate: '2026-08-01',
  endDate: '2027-07-31',
  applicationDate: '2026-08-04',
  socialDiscount: 'none',
};

test('주택가격 1억 원에서 보증금 9천만 원은 금액 조건을 충족하고 9,500만 원은 500만 원을 초과한다', () => {
  const atLimit = evaluateHugGuarantee(sample);
  const overLimit = evaluateHugGuarantee({ ...sample, deposit: 95_000_000 });
  assert.equal(atLimit.kind, 'evaluated');
  assert.equal(
    atLimit.checks.find(check => check.id === 'total').status,
    'met'
  );
  assert.equal(
    overLimit.checks.find(check => check.id === 'total').status,
    'unmet'
  );
  assert.equal(overLimit.depositReduction, 5_000_000);
});

test('선순위 5,500만 원은 주택가격 1억 원의 담보인정가액 60%를 초과한다', () => {
  const result = evaluateHugGuarantee({
    ...sample,
    deposit: 40_000_000,
    seniorLien: 55_000_000,
  });
  assert.equal(
    result.checks.find(check => check.id === 'senior').status,
    'unmet'
  );
  assert.equal(result.depositReduction, null);
});

test('수도권 7억 원과 비수도권 5억 원은 통과하고 1원 초과는 제외한다', () => {
  for (const [isCapitalArea, limit] of [
    [true, 700_000_000],
    [false, 500_000_000],
  ]) {
    for (const [deposit, status] of [
      [limit, 'met'],
      [limit + 1, 'unmet'],
    ]) {
      const result = evaluateHugGuarantee({
        ...sample,
        isCapitalArea,
        deposit,
        valuation: { kind: 'market', amount: 900_000_000 },
      });
      assert.equal(
        result.checks.find(check => check.id === 'regional').status,
        status
      );
    }
  }
});

test('공시가격만 있고 선순위가 없으면 보증금 상한은 공시가격의 126%다', () => {
  const result = evaluateHugGuarantee({
    ...sample,
    valuation: { kind: 'assessed', amount: 100_000_000 },
  });
  assert.equal(result.maxDeposit, 126_000_000);
});

test('다가구에서는 추가 보증금을 90% 담보 한도와 별도로 80% 조건에서 확인한다', () => {
  const multi = {
    ...sample,
    housingType: 'multi-house',
    deposit: 10_000_000,
    seniorLien: 45_000_000,
    priorityTenantDeposits: 20_000_000,
    additionalTenantDeposits: 7_000_000,
  };
  const atLimit = evaluateHugGuarantee(multi);
  const overLimit = evaluateHugGuarantee({
    ...multi,
    additionalTenantDeposits: 7_000_001,
  });
  assert.equal(atLimit.maxDeposit, 25_000_000);
  assert.equal(
    atLimit.checks.find(check => check.id === 'tenants').status,
    'met'
  );
  assert.equal(
    overLimit.checks.find(check => check.id === 'tenants').status,
    'unmet'
  );
});

test('월세 환산은 소재지 상한에 적용하고 보증료는 실제 보증금을 기준으로 계산한다', () => {
  const result = evaluateHugGuarantee({
    ...sample,
    deposit: 60_000_000,
    monthlyRent: 650_000,
  });
  assert.equal(result.convertedDeposit, 180_000_000);
  assert.equal(result.checks.find(check => check.id === 'total').status, 'met');
  assert.deepEqual(result.fee, {
    kind: 'estimated',
    ratePercent: 0.097,
    amount: 58_200,
    discountPercent: 0,
    surchargePercent: 0,
  });
});

test('보증료율에는 담보인정가액 기준 부채비율과 선택한 사회배려 할인을 적용한다', () => {
  const result = evaluateHugGuarantee({
    ...sample,
    deposit: 70_000_000,
    socialDiscount: 'income',
  });
  assert.deepEqual(result.fee, {
    kind: 'estimated',
    ratePercent: 0.117,
    amount: 32_760,
    discountPercent: 60,
    surchargePercent: 0,
  });
});

test('신규 보증 신청 기한은 잔금일과 전입일 중 늦은 날을 기준으로 계산한다', () => {
  const result = evaluateHugGuarantee({
    ...sample,
    contract: { ...sample.contract, moveInDate: '2026-08-03' },
  });
  assert.equal(result.applicationDeadline, '2027-01-31');
  assert.equal(result.preScreenDeadline, '2026-07-18');
});

test('6.5% 시행 전 신청과 신청 조건을 모르는 기존 갱신보증은 지원하지 않는다', () => {
  assert.equal(
    evaluateHugGuarantee({ ...sample, applicationDate: '2026-06-30' }).kind,
    'unsupported'
  );
  assert.equal(
    evaluateHugGuarantee({ ...sample, contract: { kind: 'renewal-unchanged' } })
      .kind,
    'unsupported'
  );
});
