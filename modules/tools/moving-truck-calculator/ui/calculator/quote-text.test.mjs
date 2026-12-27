import assert from 'node:assert/strict';
import test from 'node:test';

import { MOVING_DATA } from '../../domain/data.ts';
import { estimateMovingTruck } from '../../domain/estimate.ts';
import { normalizeInventory } from '../../domain/inventory.ts';
import { buildQuoteInquiryText } from './quote-text.ts';

function runPlan(draft, planId = 'original') {
  const normalized = normalizeInventory(draft, MOVING_DATA, planId);
  assert.equal(normalized.ok, true);
  const result = estimateMovingTruck({
    requestId: 1,
    dataVersion: MOVING_DATA.version,
    algorithmVersion: '1',
    plans: [
      {
        id: planId,
        units: normalized.units,
        bundleWeightFloors: normalized.bundleWeightFloors,
        boxesUnknown: normalized.boxesUnknown,
      },
    ],
    vehicles: MOVING_DATA.vehicles,
    combinations: MOVING_DATA.combinations,
    checkBudget: 500_000,
  });
  return { plan: result.plans[0], units: normalized.units };
}

test('플로터 견적 문의 텍스트는 포장 기준·크기·무게·잔짐 상태·후보·질문을 담는다', () => {
  const draft = {
    version: 2,
    dataVersion: MOVING_DATA.version,
    rows: [
      {
        id: 'plotter',
        kind: 'item',
        spaceId: 'small-bedroom',
        itemId: null,
        variantId: null,
        name: '플로터',
        size: { widthMm: 1500, depthMm: 650, heightMm: 1050 },
        sizeBasis: 'packed',
        paddingMm: null,
        quantity: 1,
        weightGrams: 72_000,
        topLoad: { kind: 'unspecified' },
        orientations: ['wdh', 'dwh'],
        separateTransport: false,
        parts: null,
      },
    ],
    unmeasured: [
      {
        id: 'um-1',
        spaceId: 'kids-room',
        itemId: 'stroller',
        name: '유모차',
        quantity: 1,
      },
    ],
    boxState: 'unknown',
    excludedByRowId: {},
    pinnedCombinationId: null,
  };
  const { plan, units } = runPlan(draft, 'original');
  const text = buildQuoteInquiryText({
    draft,
    data: MOVING_DATA,
    planId: 'original',
    plan,
    units,
  });

  assert.match(text, /원래 목록 기준/);
  assert.match(text, /플로터 1개/);
  assert.match(text, /포장 후 150 × 65 × 105cm/);
  assert.match(text, /72kg/);
  assert.match(text, /잔짐 박스: 아직 모름\(미정\)/);
  assert.match(text, /미측정 짐/);
  assert.match(text, /유모차 1개/);
  assert.match(text, /1톤 후보/);
  assert.match(text, /차량 적재함 안쪽 길이·폭·높이와 문 높이는 얼마인가요\?/);
});

test('줄인 목록 복사본은 제외 내역을 구분해 표시하고 원본을 바꾸지 않는다', () => {
  const sofa = MOVING_DATA.items.find(item => item.id === 'sofa');
  const tvStand = MOVING_DATA.items.find(item => item.id === 'tv-stand');
  const draft = {
    version: 2,
    dataVersion: MOVING_DATA.version,
    rows: [
      {
        id: 'r1',
        kind: 'item',
        spaceId: 'living',
        itemId: sofa.id,
        variantId: sofa.variants[0].id,
        name: sofa.name,
        size: sofa.variants[0].size,
        sizeBasis: 'body',
        paddingMm: null,
        quantity: 1,
        weightGrams: null,
        topLoad: { kind: 'unspecified' },
        orientations: sofa.variants[0].orientations,
        separateTransport: false,
        parts: null,
      },
      {
        id: 'r2',
        kind: 'item',
        spaceId: 'living',
        itemId: tvStand.id,
        variantId: tvStand.variants[0].id,
        name: tvStand.name,
        size: tvStand.variants[0].size,
        sizeBasis: 'body',
        paddingMm: null,
        quantity: 1,
        weightGrams: null,
        topLoad: { kind: 'unspecified' },
        orientations: tvStand.variants[0].orientations,
        separateTransport: false,
        parts: null,
      },
      {
        id: 'r3',
        kind: 'item',
        spaceId: 'kitchen',
        itemId: null,
        variantId: null,
        name: '정수기',
        size: { widthMm: 0, depthMm: 0, heightMm: 0 },
        sizeBasis: 'body',
        paddingMm: null,
        quantity: 1,
        weightGrams: null,
        topLoad: { kind: 'unspecified' },
        orientations: ['wdh', 'dwh'],
        separateTransport: true,
        parts: null,
      },
    ],
    unmeasured: [],
    boxState: 'none',
    excludedByRowId: { r1: 1 },
    pinnedCombinationId: null,
  };
  const before = structuredClone(draft);
  const { plan, units } = runPlan(draft, 'reduced');
  const text = buildQuoteInquiryText({
    draft,
    data: MOVING_DATA,
    planId: 'reduced',
    plan,
    units,
  });

  assert.match(text, /줄인 목록 기준/);
  assert.match(text, /거실 거실장 1개/);
  assert.match(text, /무게 미확인/);
  assert.match(text, /제외한 짐/);
  assert.match(text, /거실 소파 1개 제외/);
  assert.match(text, /별도 운송/);
  assert.match(text, /주방 정수기 1개/);
  assert.match(text, /잔짐 박스: 없음/);
  assert.deepEqual(draft, before);
});

test('폐기 예정 표시가 원래 목록과 줄인 목록 견적 텍스트에 각각 나타난다', () => {
  const sofa = MOVING_DATA.items.find(item => item.id === 'sofa');
  const draft = {
    version: 2,
    dataVersion: MOVING_DATA.version,
    rows: [
      {
        id: 'r1',
        kind: 'item',
        spaceId: 'living',
        itemId: sofa.id,
        variantId: sofa.variants[0].id,
        name: sofa.name,
        size: sofa.variants[0].size,
        sizeBasis: 'body',
        paddingMm: null,
        quantity: 2,
        weightGrams: null,
        topLoad: { kind: 'unspecified' },
        orientations: sofa.variants[0].orientations,
        separateTransport: false,
        disposalPlanned: true,
        parts: null,
      },
    ],
    unmeasured: [],
    boxState: 'none',
    excludedByRowId: { r1: 1 },
    pinnedCombinationId: null,
  };

  const original = runPlan(draft, 'original');
  const originalText = buildQuoteInquiryText({
    draft,
    data: MOVING_DATA,
    planId: 'original',
    plan: original.plan,
    units: original.units,
  });
  assert.match(originalText, /거실 소파 2개.*폐기 예정/);

  const reduced = runPlan(draft, 'reduced');
  const reducedText = buildQuoteInquiryText({
    draft,
    data: MOVING_DATA,
    planId: 'reduced',
    plan: reduced.plan,
    units: reduced.units,
  });
  assert.match(reducedText, /거실 소파 1개.*폐기 예정/);
  assert.match(reducedText, /거실 소파 1개 제외 \(폐기 예정\)/);
});
