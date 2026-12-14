import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CALCULATOR_SESSION_VERSION,
  applySuggestedField,
  clearToolField,
  commitToolField,
  createEmptySessionState,
  detectSharePreviewEntry,
  dismissSuggestion,
  monthsToExactYears,
  normalizeAnnualRate,
  normalizeAreaM2,
  normalizeIsoDate,
  normalizeMonths,
  normalizeRegionCode,
  normalizeWonAmount,
  parseSessionState,
  recordAutoFilledField,
  resetAllTools,
  resetSingleTool,
  resolveFieldHydration,
  resolvePurchasePairHydration,
  yearsToMonths,
} from '../public.ts';

test('단위 변환과 정규화는 30년과 360개월 왕복을 지키고 359개월은 반올림하지 않는다', () => {
  assert.equal(yearsToMonths(30), 360);
  assert.equal(monthsToExactYears(360), 30);
  assert.equal(monthsToExactYears(359), null);
  assert.equal(normalizeMonths(360), 360);
  assert.equal(normalizeMonths(0), null);
  assert.equal(normalizeMonths(12.5), null);

  assert.equal(normalizeWonAmount(0, { allowZero: true }), 0);
  assert.equal(normalizeWonAmount(0, { allowZero: false }), null);
  assert.equal(normalizeWonAmount(-100, { allowZero: true }), null);
  assert.equal(normalizeWonAmount(600_000_000.4, { allowZero: false }), null);
  assert.equal(
    normalizeWonAmount(600_000_000, { allowZero: false }),
    600_000_000
  );

  assert.equal(normalizeAnnualRate(3.5), 3.5);
  assert.equal(normalizeAnnualRate(0), 0);
  assert.equal(normalizeAnnualRate(101), null);
  assert.equal(normalizeAreaM2(84.99), 84.99);
  assert.equal(normalizeAreaM2(0), null);

  assert.equal(normalizeIsoDate('2026-12-20'), '2026-12-20');
  assert.equal(normalizeIsoDate('2026-02-30'), null);
  assert.equal(normalizeIsoDate('2026/12/20'), null);

  assert.equal(normalizeRegionCode('11680'), '11680');
  assert.equal(normalizeRegionCode('11'), null);
  assert.equal(normalizeRegionCode('invalid'), null);
});

test('6억 자동 입력 후 취득세에서 7억으로 수정하면 필요자금은 6억을 보호하고 7억 적용을 제안한다', () => {
  let state = createEmptySessionState();

  // 1. 필요자금에서 6억 입력
  state = commitToolField(state, {
    toolId: 'home-buying-funds-calculator',
    mode: 'resale',
    fieldName: 'salePrice',
    value: 600_000_000,
    sharedKey: 'purchase.priceWon',
    sharedValue: 600_000_000,
    now: 1000,
  });
  assert.equal(state.shared['purchase.priceWon']?.value, 600_000_000);
  assert.equal(state.shared['purchase.priceWon']?.seq, 1);

  // 2. 취득세 첫 방문 -> 6억 자동 입력
  const acqFirst = resolveFieldHydration(state, {
    toolId: 'acquisition-tax-calculator',
    fieldName: 'salePrice',
    sharedKey: 'purchase.priceWon',
    policy: 'auto',
  });
  assert.equal(acqFirst.action, 'auto-fill');
  assert.equal(acqFirst.sharedEntry?.value, 600_000_000);
  assert.equal(
    acqFirst.sharedEntry?.sourceTool,
    'home-buying-funds-calculator'
  );

  state = recordAutoFilledField(state, {
    toolId: 'acquisition-tax-calculator',
    fieldName: 'salePrice',
    value: '600000000',
    sourceTool: 'home-buying-funds-calculator',
    appliedSeq: 1,
    now: 2000,
  });
  // 자동 입력은 seq나 shared를 바꾸지 않는다.
  assert.equal(state.seq, 1);
  assert.equal(
    state.shared['purchase.priceWon']?.sourceTool,
    'home-buying-funds-calculator'
  );

  // 3. 취득세에서 7억으로 수정
  state = commitToolField(state, {
    toolId: 'acquisition-tax-calculator',
    fieldName: 'salePrice',
    value: '700000000',
    sharedKey: 'purchase.priceWon',
    sharedValue: 700_000_000,
    now: 3000,
  });
  assert.equal(state.shared['purchase.priceWon']?.value, 700_000_000);
  assert.equal(
    state.shared['purchase.priceWon']?.sourceTool,
    'acquisition-tax-calculator'
  );
  assert.equal(state.shared['purchase.priceWon']?.seq, 2);

  // 4. 필요자금 복귀 -> 기존 6억 보호 + 7억 제안
  const fundsReturn = resolveFieldHydration(state, {
    toolId: 'home-buying-funds-calculator',
    mode: 'resale',
    fieldName: 'salePrice',
    sharedKey: 'purchase.priceWon',
    policy: 'auto',
    currentValue: 600_000_000,
  });
  assert.equal(fundsReturn.action, 'keep-draft');
  assert.equal(fundsReturn.draftValue, 600_000_000);
  assert.equal(fundsReturn.suggestion?.value, 700_000_000);
  assert.equal(
    fundsReturn.suggestion?.sourceTool,
    'acquisition-tax-calculator'
  );
  assert.equal(fundsReturn.suggestion?.reason, 'newer-shared');

  // 5. 사용자가 7억 적용
  state = applySuggestedField(state, {
    toolId: 'home-buying-funds-calculator',
    mode: 'resale',
    fieldName: 'salePrice',
    value: 700_000_000,
    sourceTool: 'acquisition-tax-calculator',
    appliedSeq: 2,
    now: 4000,
  });
  // 제안 적용 시 shared를 새 seq로 덮어쓰지 않고 기존 seq를 보존한다.
  assert.equal(state.seq, 2);

  const fundsAfterApply = resolveFieldHydration(state, {
    toolId: 'home-buying-funds-calculator',
    mode: 'resale',
    fieldName: 'salePrice',
    sharedKey: 'purchase.priceWon',
    policy: 'auto',
    currentValue: 700_000_000,
  });
  assert.equal(fundsAfterApply.action, 'keep-draft');
  assert.equal(fundsAfterApply.suggestion, null);
});

test('사용자가 비운 필드는 보호되고 본인이 올린 공통값만 철회한다', () => {
  let state = createEmptySessionState();

  state = commitToolField(state, {
    toolId: 'home-hero',
    fieldName: 'salePrice',
    value: 500_000_000,
    sharedKey: 'purchase.priceWon',
    sharedValue: 500_000_000,
    now: 1000,
  });

  // 본인이 올린 값을 지우면 빈칸을 보호하고 공통값도 철회한다.
  state = clearToolField(state, {
    toolId: 'home-hero',
    fieldName: 'salePrice',
    emptyValue: 0,
    sharedKey: 'purchase.priceWon',
    now: 2000,
  });
  assert.equal(state.shared['purchase.priceWon'], undefined);

  const homeRevisit = resolveFieldHydration(state, {
    toolId: 'home-hero',
    fieldName: 'salePrice',
    sharedKey: 'purchase.priceWon',
    policy: 'auto',
  });
  assert.equal(homeRevisit.action, 'keep-draft');
  assert.equal(homeRevisit.draftValue, 0);

  // 다른 화면(취득세)이 8억을 올린 뒤 홈에서 지워도 취득세의 8억은 지워지지 않는다.
  state = commitToolField(state, {
    toolId: 'acquisition-tax-calculator',
    fieldName: 'salePrice',
    value: '800000000',
    sharedKey: 'purchase.priceWon',
    sharedValue: 800_000_000,
    now: 3000,
  });
  state = clearToolField(state, {
    toolId: 'home-hero',
    fieldName: 'salePrice',
    emptyValue: 0,
    sharedKey: 'purchase.priceWon',
    now: 4000,
  });
  assert.equal(state.shared['purchase.priceWon']?.value, 800_000_000);
});

test('잘못된 값이나 예시 기본값은 공통값으로 전파되지 않는다', () => {
  let state = createEmptySessionState();
  state = commitToolField(state, {
    toolId: 'acquisition-tax-calculator',
    fieldName: 'salePrice',
    value: '0',
    sharedKey: 'purchase.priceWon',
    sharedValue: 0, // 매매가 0은 유효한 매매가 공통값으로 올리지 않음
    now: 1000,
  });
  assert.equal(state.shared['purchase.priceWon'], undefined);
  assert.equal(state.seq, 0);
});

test('동일 버전 제안은 닫기 후 반복 노출되지 않고, 새 버전이 오면 다시 제안한다', () => {
  let state = createEmptySessionState();
  state = commitToolField(state, {
    toolId: 'home-buying-funds-calculator',
    mode: 'resale',
    fieldName: 'salePrice',
    value: 500_000_000,
    sharedKey: 'purchase.priceWon',
    sharedValue: 500_000_000,
    now: 1000,
  });
  state = commitToolField(state, {
    toolId: 'acquisition-tax-calculator',
    fieldName: 'salePrice',
    value: '700000000',
    sharedKey: 'purchase.priceWon',
    sharedValue: 700_000_000,
    now: 2000,
  });

  state = dismissSuggestion(state, {
    toolId: 'home-buying-funds-calculator',
    mode: 'resale',
    fieldName: 'salePrice',
    dismissedSeq: 2,
    now: 2500,
  });

  const suppressed = resolveFieldHydration(state, {
    toolId: 'home-buying-funds-calculator',
    mode: 'resale',
    fieldName: 'salePrice',
    sharedKey: 'purchase.priceWon',
    policy: 'auto',
    currentValue: 500_000_000,
  });
  assert.equal(suppressed.suggestion, null);

  state = commitToolField(state, {
    toolId: 'acquisition-tax-calculator',
    fieldName: 'salePrice',
    value: '750000000',
    sharedKey: 'purchase.priceWon',
    sharedValue: 750_000_000,
    now: 3000,
  });
  const renewed = resolveFieldHydration(state, {
    toolId: 'home-buying-funds-calculator',
    mode: 'resale',
    fieldName: 'salePrice',
    sharedKey: 'purchase.priceWon',
    policy: 'auto',
    currentValue: 500_000_000,
  });
  assert.equal(renewed.suggestion?.value, 750_000_000);
});

test('개별 초기화 후 기존 공통값은 자동 복원되지 않고 불러오기만 허용하며, 다른 계산기 초안은 유지된다', () => {
  let state = createEmptySessionState();
  state = commitToolField(state, {
    toolId: 'home-hero',
    fieldName: 'salePrice',
    value: 600_000_000,
    sharedKey: 'purchase.priceWon',
    sharedValue: 600_000_000,
    now: 1000,
  });
  state = commitToolField(state, {
    toolId: 'acquisition-tax-calculator',
    fieldName: 'housesAfter',
    value: '2',
    now: 1500,
  });

  state = resetSingleTool(state, {
    toolId: 'acquisition-tax-calculator',
    now: 2000,
  });

  // 홈 초안과 공통값은 남는다.
  assert.equal(state.shared['purchase.priceWon']?.value, 600_000_000);
  assert.equal(
    state.drafts['home-hero:default']?.values.salePrice,
    600_000_000
  );

  // 취득세 재진입 시 자동 입력되지 않고 '불러오기' 제안으로 내려간다.
  const afterReset = resolveFieldHydration(state, {
    toolId: 'acquisition-tax-calculator',
    fieldName: 'salePrice',
    sharedKey: 'purchase.priceWon',
    policy: 'auto',
  });
  assert.equal(afterReset.action, 'suggest');
  assert.equal(afterReset.suggestion?.reason, 'after-reset');
  assert.equal(afterReset.suggestion?.value, 600_000_000);

  // 이후 홈에서 새 값(6.5억)을 입력하면 새 공통값으로 다시 자동 입력될 수 있다.
  state = commitToolField(state, {
    toolId: 'home-hero',
    fieldName: 'salePrice',
    value: 650_000_000,
    sharedKey: 'purchase.priceWon',
    sharedValue: 650_000_000,
    now: 3000,
  });
  const afterNewCommit = resolveFieldHydration(state, {
    toolId: 'acquisition-tax-calculator',
    fieldName: 'salePrice',
    sharedKey: 'purchase.priceWon',
    policy: 'auto',
  });
  assert.equal(afterNewCommit.action, 'auto-fill');
  assert.equal(afterNewCommit.sharedEntry?.value, 650_000_000);
});

test('전체 초기화는 세대 번호를 올려 오래된 쓰기를 차단한다', () => {
  let state = createEmptySessionState(0);
  state = commitToolField(state, {
    toolId: 'home-hero',
    fieldName: 'salePrice',
    value: 600_000_000,
    sharedKey: 'purchase.priceWon',
    sharedValue: 600_000_000,
    now: 1000,
  });

  const staleGeneration = state.generation;
  state = resetAllTools(state);
  assert.equal(state.generation, staleGeneration + 1);
  assert.deepEqual(state.shared, {});
  assert.deepEqual(state.drafts, {});

  // 이전 화면에서 지연 저장이 들어와도 세대 불일치로 무시된다.
  const ignored = commitToolField(state, {
    toolId: 'home-hero',
    fieldName: 'salePrice',
    value: 900_000_000,
    sharedKey: 'purchase.priceWon',
    sharedValue: 900_000_000,
    expectedGeneration: staleGeneration,
    now: 2000,
  });
  assert.deepEqual(ignored, state);
});

test('parseSessionState는 손상된 JSON이나 버전 불일치를 거부하고 부분 손상 항목만 무시한다', () => {
  assert.equal(parseSessionState('{broken'), null);
  assert.equal(parseSessionState('[]'), null);
  assert.equal(
    parseSessionState(
      JSON.stringify({ version: CALCULATOR_SESSION_VERSION + 1, generation: 0 })
    ),
    null
  );

  const partial = parseSessionState(
    JSON.stringify({
      version: 1,
      generation: 2,
      seq: 5,
      shared: {
        'purchase.priceWon': {
          value: 550_000_000,
          sourceTool: 'home-hero',
          seq: 5,
          updatedAt: 1000,
        },
        'purchase.regionCode': {
          value: 'invalid-region',
          sourceTool: 'home-hero',
          seq: 4,
          updatedAt: 900,
        },
      },
      drafts: {
        'home-hero:default': {
          toolId: 'home-hero',
          mode: 'default',
          values: { salePrice: 550_000_000 },
          fields: {
            salePrice: { provenance: 'user-input', appliedSeq: 5 },
          },
          updatedAt: 1000,
        },
        broken: 'not-an-object',
      },
    })
  );

  assert.ok(partial);
  assert.equal(partial.generation, 2);
  assert.equal(partial.shared['purchase.priceWon']?.value, 550_000_000);
  assert.equal(partial.shared['purchase.regionCode'], undefined);
  assert.ok(partial.drafts['home-hero:default']);
  assert.equal(partial.drafts.broken, undefined);
});

test('detectSharePreviewEntry는 share=1, 과거 파라미터 링크, 내부 handoff, 일반 유입 쿼리를 구분한다', () => {
  const keys = ['salePrice', 'regionCode', 'isOver85m2'];

  assert.equal(
    detectSharePreviewEntry(new URLSearchParams('share=1'), {
      calculatorParamKeys: keys,
      hasValidInternalHandoff: false,
    }),
    true
  );

  assert.equal(
    detectSharePreviewEntry(new URLSearchParams('salePrice=500000000'), {
      calculatorParamKeys: keys,
      hasValidInternalHandoff: false,
    }),
    true
  );

  assert.equal(
    detectSharePreviewEntry(
      new URLSearchParams('regionCode=28185&isOver85m2=true'),
      {
        calculatorParamKeys: keys,
        hasValidInternalHandoff: true,
      }
    ),
    false
  );

  assert.equal(
    detectSharePreviewEntry(
      new URLSearchParams('utm_source=naver&utm_medium=cpc'),
      {
        calculatorParamKeys: keys,
        hasValidInternalHandoff: false,
      }
    ),
    false
  );
});

test('매매가·소재지 중 하나라도 보호된 값과 충돌하면 다른 집의 값도 자동 입력하지 않고 함께 제안한다', () => {
  // 1. 재현 케이스: 취득세에서 인천 연수구(28185) 선택 후 홈에서 서울 강남구(11680) + 매매가 7억 입력
  let state = createEmptySessionState();
  state = commitToolField(state, {
    toolId: 'acquisition-tax-calculator',
    fieldName: 'regionCode',
    value: '28185',
    sharedKey: 'purchase.regionCode',
    sharedValue: '28185',
    now: 1000,
  });
  state = commitToolField(state, {
    toolId: 'home-hero',
    fieldName: 'regionCode',
    value: '11680',
    sharedKey: 'purchase.regionCode',
    sharedValue: '11680',
    now: 2000,
  });
  state = commitToolField(state, {
    toolId: 'home-hero',
    fieldName: 'salePrice',
    value: 700_000_000,
    sharedKey: 'purchase.priceWon',
    sharedValue: 700_000_000,
    now: 2100,
  });

  const acqPair = resolvePurchasePairHydration(state, {
    toolId: 'acquisition-tax-calculator',
    priceFieldName: 'salePrice',
    regionFieldName: 'regionCode',
    priceCurrentValue: '600000000',
    regionCurrentValue: '11680',
  });
  assert.equal(acqPair.region.action, 'keep-draft');
  assert.equal(acqPair.region.draftValue, '28185');
  assert.equal(acqPair.region.suggestion?.value, '11680');
  assert.equal(acqPair.price.action, 'suggest');
  assert.equal(acqPair.price.suggestion?.value, 700_000_000);
  assert.equal(acqPair.price.suggestion?.sourceTool, 'home-hero');

  // 2. 충돌 상태에서 기존 소재지 제안을 닫아도 다른 집의 매매가가 자동 입력되지 않는다.
  const afterDismissRegion = dismissSuggestion(state, {
    toolId: 'acquisition-tax-calculator',
    fieldName: 'regionCode',
    dismissedSeq: acqPair.region.suggestion.seq,
    now: 2500,
  });
  const acqAfterDismiss = resolvePurchasePairHydration(afterDismissRegion, {
    toolId: 'acquisition-tax-calculator',
    priceFieldName: 'salePrice',
    regionFieldName: 'regionCode',
    priceCurrentValue: '600000000',
    regionCurrentValue: '11680',
  });
  assert.equal(acqAfterDismiss.region.suggestion, null);
  assert.notEqual(acqAfterDismiss.price.action, 'auto-fill');
  assert.equal(acqAfterDismiss.price.action, 'suggest');
  assert.equal(acqAfterDismiss.price.suggestion?.value, 700_000_000);

  // 3. 대칭 케이스: 매매가가 보호된 값과 충돌하면 새 소재지도 자동 입력하지 않고 제안한다.
  let priceProtectedState = createEmptySessionState();
  priceProtectedState = commitToolField(priceProtectedState, {
    toolId: 'acquisition-tax-calculator',
    fieldName: 'salePrice',
    value: '600000000',
    sharedKey: 'purchase.priceWon',
    sharedValue: 600_000_000,
    now: 1000,
  });
  priceProtectedState = commitToolField(priceProtectedState, {
    toolId: 'home-hero',
    fieldName: 'salePrice',
    value: 700_000_000,
    sharedKey: 'purchase.priceWon',
    sharedValue: 700_000_000,
    now: 2000,
  });
  priceProtectedState = commitToolField(priceProtectedState, {
    toolId: 'home-hero',
    fieldName: 'regionCode',
    value: '11680',
    sharedKey: 'purchase.regionCode',
    sharedValue: '11680',
    now: 2100,
  });
  const symmetricPair = resolvePurchasePairHydration(priceProtectedState, {
    toolId: 'acquisition-tax-calculator',
    priceFieldName: 'salePrice',
    regionFieldName: 'regionCode',
    priceCurrentValue: '600000000',
    regionCurrentValue: '11680',
  });
  assert.equal(symmetricPair.price.action, 'keep-draft');
  assert.equal(symmetricPair.price.suggestion?.value, 700_000_000);
  assert.equal(symmetricPair.region.action, 'suggest');
  assert.equal(symmetricPair.region.suggestion?.value, '11680');

  // 4. 비충돌 케이스: 취득세에서 인천 연수구를 선택했고 홈에서 매매가 7억만 입력한 경우(소재지 충돌 없음) 매매가는 자동 입력 허용
  let nonConflictingState = createEmptySessionState();
  nonConflictingState = commitToolField(nonConflictingState, {
    toolId: 'acquisition-tax-calculator',
    fieldName: 'regionCode',
    value: '28185',
    sharedKey: 'purchase.regionCode',
    sharedValue: '28185',
    now: 1000,
  });
  nonConflictingState = commitToolField(nonConflictingState, {
    toolId: 'home-hero',
    fieldName: 'salePrice',
    value: 700_000_000,
    sharedKey: 'purchase.priceWon',
    sharedValue: 700_000_000,
    now: 2000,
  });
  const nonConflictingPair = resolvePurchasePairHydration(nonConflictingState, {
    toolId: 'acquisition-tax-calculator',
    priceFieldName: 'salePrice',
    regionFieldName: 'regionCode',
    priceCurrentValue: '600000000',
    regionCurrentValue: '11680',
  });
  assert.equal(nonConflictingPair.region.action, 'keep-draft');
  assert.equal(nonConflictingPair.region.suggestion, null);
  assert.equal(nonConflictingPair.price.action, 'auto-fill');
  assert.equal(nonConflictingPair.price.sharedEntry?.value, 700_000_000);
});
