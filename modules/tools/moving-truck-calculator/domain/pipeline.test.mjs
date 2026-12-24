import assert from 'node:assert/strict';
import test from 'node:test';

import { MOVING_DATA } from './data.ts';
import { estimateMovingTruck } from './estimate.ts';
import {
  parseInventoryDraft,
  serializeInventoryDraft,
} from './inventory-draft.ts';
import { getDefaultParts, normalizeInventory } from './inventory.ts';
import {
  FIXTURE_DATA,
  T01_DRAFT,
  T01_REQUEST,
  T13_DRAFT,
  T13_REQUEST,
} from './test-fixtures.ts';

function estimateDraft(draft, data, base, planIds) {
  const restored = parseInventoryDraft(serializeInventoryDraft(draft));
  assert.equal(restored.ok, true);
  const plans = planIds.map(id => {
    const { ok, ...plan } = normalizeInventory(restored.draft, data, id);
    delete plan.separateRowIds;
    assert.equal(ok, true);
    return { id, ...plan };
  });
  return estimateMovingTruck({ ...base, plans });
}

test('T01 저장했다 읽은 목록도 미리 변환한 요청과 같은 추천을 낸다', () => {
  assert.deepEqual(
    estimateDraft(T01_DRAFT, FIXTURE_DATA, T01_REQUEST, [
      'original',
      'reduced',
    ]),
    estimateMovingTruck(T01_REQUEST)
  );
});

test('T13 박스를 고르기만 한 목록은 추정값으로 채운 요청과 같은 추천을 낸다', () => {
  assert.deepEqual(
    estimateDraft(T13_DRAFT, FIXTURE_DATA, T13_REQUEST, ['original']),
    estimateMovingTruck(T13_REQUEST)
  );
});

function toRow(variant, kind, itemId, spaceId, overrides = {}) {
  return {
    id: variant.id,
    kind,
    spaceId,
    itemId,
    variantId: variant.id,
    name: variant.id,
    size: variant.size,
    sizeBasis: variant.sizeBasis,
    paddingMm: variant.paddingMm,
    quantity: 1,
    weightGrams: null,
    topLoad: variant.topLoad,
    orientations: variant.orientations,
    estimatedOrientations: variant.estimatedOrientations ?? [],
    separateTransport: false,
    parts: null,
    ...overrides,
  };
}

function estimateWithRealData(rows) {
  return estimateDraft(
    {
      ...T01_DRAFT,
      dataVersion: MOVING_DATA.version,
      rows,
      boxState: 'entered',
      excludedByRowId: {},
    },
    MOVING_DATA,
    {
      ...T01_REQUEST,
      checkBudget: 500_000,
      vehicles: MOVING_DATA.vehicles,
      combinations: MOVING_DATA.combinations,
    },
    ['original']
  ).plans[0];
}

function firstVariantRow(itemId, overrides) {
  const item = MOVING_DATA.items.find(({ id }) => id === itemId);
  return toRow(item.variants[0], 'item', item.id, item.spaceId, overrides);
}

test('운영 자료의 모든 대표 규격과 박스는 오류 없이 부피를 계산한다', () => {
  const rows = [
    ...MOVING_DATA.items.flatMap(item =>
      item.variants.map(variant =>
        toRow(variant, 'item', item.id, item.spaceId)
      )
    ),
    ...MOVING_DATA.boxPresets.map(box => toRow(box, 'box', null, 'etc')),
  ];

  const plan = estimateWithRealData(rows);

  assert.ok(plan.totalVolumeMm3 > 0);
  assert.equal(plan.combinations.length, 8);
  assert.equal(
    plan.combinations.some(({ status }) => status === 'error'),
    false
  );
});

test('매트리스와 책장은 자세를 바꿔 1톤에 싣고 추정한 자세라고 알린다', () => {
  const plan = estimateWithRealData([
    firstVariantRow('mattress'),
    firstVariantRow('bookcase'),
  ]);

  assert.equal(plan.recommendation.combinationId, '1t');
  assert.ok(plan.warnings.includes('orientation-estimated'));
});

const WARDROBE = MOVING_DATA.items.find(({ id }) => id === 'wardrobe');

function estimateWardrobe(variant) {
  return estimateWithRealData([
    toRow(variant, 'item', WARDROBE.id, WARDROBE.spaceId, {
      parts: getDefaultParts(variant),
    }),
  ]);
}

test('장롱과 붙박이장은 어떤 규격을 골라도 실을 차량을 추천한다', () => {
  const missing = WARDROBE.variants.filter(
    variant => estimateWardrobe(variant).recommendation.kind !== 'recommended'
  );

  assert.deepEqual(
    missing.map(({ id }) => id),
    []
  );
});

test('10자 장롱은 자세를 추정해 싣고, 세워서는 실을 차량이 없다고 알린다', () => {
  const plan = estimateWardrobe(
    WARDROBE.variants.find(({ id }) => id === 'wardrobe-10-ja')
  );

  assert.equal(plan.weight.unknownCount, 3);
  assert.ok(plan.warnings.includes('orientation-estimated'));
  assert.equal(plan.conservative.recommendation.kind, 'none');
});

test('자세를 바꾸지 않기로 한 매트리스는 추정한 자세를 쓰지 않는다', () => {
  const plan = estimateWithRealData([
    firstVariantRow('mattress', { orientations: ['wdh', 'dwh'] }),
  ]);

  assert.notEqual(plan.recommendation.combinationId, '1t');
  assert.equal(plan.warnings.includes('orientation-estimated'), false);
});

test('크기를 고친 매트리스도 추정한 자세라고 알리고 기본 자세로 다시 계산한다', () => {
  const [variant] = MOVING_DATA.items.find(
    ({ id }) => id === 'mattress'
  ).variants;
  const plan = estimateWithRealData([
    firstVariantRow('mattress', {
      variantId: null,
      size: { ...variant.size, heightMm: 280 },
      paddingMm: { widthMm: 0, depthMm: 0, heightMm: 0 },
      weightGrams: 30_000,
      topLoad: { kind: 'forbidden' },
    }),
  ]);

  assert.ok(plan.warnings.includes('orientation-estimated'));
  assert.notEqual(
    plan.conservative.recommendation.combinationId,
    plan.recommendation.combinationId
  );
});

test('옆으로 세운 자세만 남긴 매트리스는 사용자가 고른 자세로 본다', () => {
  const plan = estimateWithRealData([
    firstVariantRow('mattress', { orientations: ['dhw', 'hdw'] }),
  ]);

  assert.equal(plan.recommendation.combinationId, '1t');
  assert.equal(plan.warnings.includes('orientation-estimated'), false);
});

test('대표 박스는 추정한 단수로 쌓아 바닥 면적보다 많이 싣는다', () => {
  const box = MOVING_DATA.boxPresets.find(({ id }) => id === 'box-large');
  const plan = estimateWithRealData([
    toRow(box, 'box', null, 'etc', { quantity: 60 }),
  ]);

  // 1톤 바닥에는 한 층으로 25개 안팎만 놓인다.
  assert.equal(plan.recommendation.combinationId, '1t');
  assert.ok(plan.warnings.includes('stacking-estimated'));
  assert.notEqual(plan.conservative.recommendation.combinationId, '1t');
});

test('운영 자료에서 5톤 2대를 넘는 짐과 maxVehicles: 10을 주면 3대 이상을 추천한다', () => {
  const sofa = MOVING_DATA.items.find(({ id }) => id === 'sofa');
  const variant = sofa.variants.find(({ id }) => id.includes('3'));
  const plan = estimateDraft(
    {
      ...T01_DRAFT,
      dataVersion: MOVING_DATA.version,
      rows: [
        toRow(variant, 'item', sofa.id, sofa.spaceId, {
          quantity: 35,
          weightGrams: 50_000,
        }),
      ],
      boxState: 'none',
      excludedByRowId: {},
    },
    MOVING_DATA,
    {
      ...T01_REQUEST,
      checkBudget: 500_000,
      vehicles: MOVING_DATA.vehicles,
      combinations: MOVING_DATA.combinations,
      maxVehicles: 10,
    },
    ['original']
  ).plans[0];

  assert.equal(plan.recommendation.kind, 'recommended');
  const recommended = plan.extraCombinations?.find(
    combo => combo.id === plan.recommendation.combinationId
  );
  assert.ok(recommended && recommended.vehicleIds.length >= 3);
  assert.equal(
    plan.combinations.some(({ status }) => status === 'error'),
    false
  );
});
