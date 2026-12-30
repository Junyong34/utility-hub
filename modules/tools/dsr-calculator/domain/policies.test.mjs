import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DSR_POLICY_PERIODS,
  getDsrPolicyFor,
  getKstIsoDate,
  resolveDsrPolicy,
} from '../public.ts';

function selectPolicy(date) {
  const { preset, ...selection } = getDsrPolicyFor(date);

  return { version: preset.version, ...selection };
}

const H2_2025 = {
  version: '2025-h2',
  effectiveFrom: '2025-10-16',
  effectiveTo: '2025-12-31',
};
const H1_2026 = {
  version: '2026-h1',
  effectiveFrom: '2026-01-01',
  effectiveTo: '2026-06-30',
};
const H2_2026 = {
  version: '2026-h2',
  effectiveFrom: '2026-07-01',
  effectiveTo: '2026-12-31',
};

const H1_2027 = {
  version: '2027-h1',
  effectiveFrom: '2027-01-01',
  effectiveTo: '2027-06-30',
};

test('시행일 당일부터 종료일 당일까지 해당 정책을 선택한다', () => {
  assert.deepEqual(
    [
      '2025-10-16',
      '2025-12-31',
      '2026-01-01',
      '2026-06-30',
      '2026-07-01',
      '2026-12-11',
      '2026-12-31',
      '2027-01-01',
      '2027-06-30',
    ].map(selectPolicy),
    [
      H2_2025,
      H2_2025,
      H1_2026,
      H1_2026,
      H2_2026,
      H2_2026,
      H2_2026,
      H1_2027,
      H1_2027,
    ].map(policy => ({ ...policy, isOutdated: false }))
  );
});

test('마지막 정책이 끝난 뒤의 날짜는 최신 정책을 주고 미반영으로 알린다', () => {
  assert.deepEqual(['2027-07-01', '2030-05-05'].map(selectPolicy), [
    { ...H1_2027, isOutdated: true },
    { ...H1_2027, isOutdated: true },
  ]);
});

test('가장 이른 정책보다 앞선 날짜는 가장 이른 정책을 주고 미반영으로 알린다', () => {
  assert.deepEqual(
    ['2025-10-15', '2025-07-01', '2020-01-01'].map(selectPolicy),
    [
      { ...H2_2025, isOutdated: true },
      { ...H2_2025, isOutdated: true },
      { ...H2_2025, isOutdated: true },
    ]
  );
});

test('달력에 없는 날짜나 날짜가 아닌 값은 거부한다', () => {
  for (const date of ['', '2026-7-1', '2026-02-30', '2026-07-01T00:00:00Z']) {
    assert.throws(() => getDsrPolicyFor(date), RangeError);
  }
});

test('getKstIsoDate는 UTC 시각을 한국 날짜(YYYY-MM-DD)로 변환한다', () => {
  assert.equal(getKstIsoDate(new Date('2026-06-30T14:59:59Z')), '2026-06-30');
  assert.equal(getKstIsoDate(new Date('2026-06-30T15:00:00Z')), '2026-07-01');
  assert.equal(getKstIsoDate(new Date('2026-12-31T15:00:00Z')), '2027-01-01');
});

test('2027년 상반기에도 2026년 하반기와 같은 스트레스 금리를 적용한다', () => {
  const appliedRates = policyVersion =>
    [
      { loanType: 'mortgage', regionType: 'capital' },
      { loanType: 'mortgage', regionType: 'local' },
      { loanType: 'credit', regionType: 'none', balance: 100_000_001 },
    ].map(
      loan =>
        resolveDsrPolicy({
          policyVersion,
          lenderGroup: 'bank',
          existingLoans: [],
          newLoan: {
            id: 'new-loan',
            name: '신규 대출',
            balance: 300_000_000,
            annualRate: 4.2,
            termMonths: 360,
            repaymentMethod: 'equal-payment',
            rateType: 'variable',
            ...loan,
          },
        }).appliedStressRate
    );

  assert.deepEqual(appliedRates('2027-h1'), [3, 0.75, 1.5]);
  assert.deepEqual(appliedRates('2026-h2'), appliedRates('2027-h1'));
});

test('2026년 하반기에도 수도권 3.0%와 지방 0.75% 스트레스 금리를 적용한다', () => {
  const resolve = regionType =>
    resolveDsrPolicy({
      policyVersion: '2026-h2',
      lenderGroup: 'bank',
      existingLoans: [],
      newLoan: {
        id: 'new-loan',
        name: '신규 대출',
        loanType: 'mortgage',
        balance: 300_000_000,
        annualRate: 4.2,
        termMonths: 360,
        repaymentMethod: 'equal-payment',
        rateType: 'variable',
        regionType,
      },
    });

  assert.deepEqual(['capital', 'local'].map(resolve), [
    {
      version: '2026-h2',
      label: '2026년 하반기 정책',
      regulatoryLimit: 40,
      baseStressRate: 3,
      stageFactor: 1,
      rateTypeFactor: 1,
      appliedStressRate: 3,
      stressRateReason: '수도권·규제지역 주담대 3단계 하한',
      notes: ['수도권·규제지역 주담대는 3.0% 하한을 우선 적용합니다.'],
    },
    {
      version: '2026-h2',
      label: '2026년 하반기 정책',
      regulatoryLimit: 40,
      baseStressRate: 1.5,
      stageFactor: 0.5,
      rateTypeFactor: 1,
      appliedStressRate: 0.75,
      stressRateReason: '지방 주담대 2단계 수준 유지',
      notes: ['지방 주담대는 2026년 하반기에도 2단계 수준을 유지합니다.'],
    },
  ]);
});

test('policy_periods_are_contiguous_and_linked_to_official_sources', () => {
  let nextDate;
  for (const { effectiveFrom, effectiveTo, version } of DSR_POLICY_PERIODS) {
    assert.ok(effectiveFrom <= effectiveTo);
    if (nextDate) assert.equal(effectiveFrom, nextDate);
    nextDate = new Date(Date.parse(effectiveTo) + 86400000)
      .toISOString()
      .slice(0, 10);
    assert.equal(getDsrPolicyFor(effectiveTo).preset.version, version);

    const { preset } = getDsrPolicyFor(effectiveFrom);
    assert.equal(preset.version, version);
    assert.ok(preset.checkedAt && preset.sources.length > 0);
    assert.ok(
      preset.sources?.some(source => source.url.startsWith('https://'))
    );
  }
});
