import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatAffordableDefaultRateHint,
  resolveAffordableDefaultRateInfo,
} from './default-rate-info.ts';

function makeSummary({
  isSampleData = false,
  freshness = 'fresh',
  range = { minRate: 3.8, maxRate: 5.0 },
  latestDisclosureMonth = '2026-11',
  sourceName = '금융감독원 금융상품통합비교공시',
} = {}) {
  return {
    isSampleData,
    disclosures: {
      freshness,
      sourceName,
      items: [
        {
          id: 'mortgage',
          label: '주택담보대출',
          repaymentType: 'installment',
          bankCount: 16,
          range,
          latestDisclosureMonth,
        },
        {
          id: 'jeonse',
          label: '전세자금대출',
          repaymentType: 'bullet',
          bankCount: 10,
          range: null,
          latestDisclosureMonth,
        },
      ],
    },
  };
}

test('defaultRateInfo_uses_disclosure_midpoint_and_source_when_fresh', () => {
  const info = resolveAffordableDefaultRateInfo(makeSummary(), 4.2);

  assert.deepEqual(info, {
    defaultRate: 4.4,
    kind: 'disclosure-midpoint',
    sourceName: '금융감독원 금융상품통합비교공시',
    disclosureMonth: '2026-11',
    freshness: 'fresh',
    isSampleData: false,
    range: { minRate: 3.8, maxRate: 5.0 },
  });

  const hint = formatAffordableDefaultRateHint(info);
  assert.match(hint, /금융감독원 금융상품통합비교공시/);
  assert.match(hint, /2026년 11월/);
  assert.match(hint, /3\.80%~5\.00%/);
  assert.match(hint, /산술 중간값/);
  assert.doesNotMatch(hint, /지연|가정값|예시/);
});

test('defaultRateInfo_marks_delayed_disclosure_status', () => {
  const info = resolveAffordableDefaultRateInfo(
    makeSummary({ freshness: 'delayed' }),
    4.2
  );

  assert.equal(info.kind, 'disclosure-midpoint');
  assert.equal(info.freshness, 'delayed');
  const hint = formatAffordableDefaultRateHint(info);
  assert.match(hint, /반영 지연/);
  assert.match(hint, /2026년 11월/);
});

test('defaultRateInfo_marks_sample_data_explicitly', () => {
  const info = resolveAffordableDefaultRateInfo(
    makeSummary({ isSampleData: true, sourceName: '예시 은행 공시' }),
    4.2
  );

  assert.equal(info.kind, 'disclosure-midpoint');
  assert.equal(info.isSampleData, true);
  const hint = formatAffordableDefaultRateHint(info);
  assert.match(hint, /예시 공시 자료/);
  assert.match(hint, /산술 중간값/);
});

test('defaultRateInfo_falls_back_to_assumption_when_range_missing_or_freshness_missing', () => {
  const missingRange = resolveAffordableDefaultRateInfo(
    makeSummary({ range: null }),
    4.2
  );
  assert.equal(missingRange.kind, 'fallback-assumption');
  assert.equal(missingRange.defaultRate, 4.2);
  assert.equal(missingRange.freshness, 'missing');
  assert.match(formatAffordableDefaultRateHint(missingRange), /기본 가정값/);
  assert.match(formatAffordableDefaultRateHint(missingRange), /4\.20%/);

  const missingFreshness = resolveAffordableDefaultRateInfo(
    makeSummary({ freshness: 'missing' }),
    4.2
  );
  assert.equal(missingFreshness.kind, 'fallback-assumption');
  assert.equal(missingFreshness.defaultRate, 4.2);
  assert.match(
    formatAffordableDefaultRateHint(missingFreshness),
    /기본 가정값/
  );
});
