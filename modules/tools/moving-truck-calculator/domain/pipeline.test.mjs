import assert from 'node:assert/strict';
import test from 'node:test';

import { MOVING_DATA } from './data.ts';
import { estimateMovingTruck } from './estimate.ts';
import {
  parseInventoryDraft,
  serializeInventoryDraft,
} from './inventory-draft.ts';
import { normalizeInventory } from './inventory.ts';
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

test('운영 자료의 모든 대표 규격과 박스는 오류 없이 부피를 계산한다', () => {
  const toRow = (variant, kind, itemId, spaceId) => ({
    id: variant.id,
    kind,
    spaceId,
    itemId,
    variantId: variant.id,
    name: variant.label,
    size: variant.size,
    sizeBasis: variant.sizeBasis,
    paddingMm: variant.paddingMm,
    quantity: 1,
    weightGrams: null,
    topLoad: variant.topLoad,
    orientations: variant.orientations,
    separateTransport: false,
    parts: null,
  });
  const rows = [
    ...MOVING_DATA.items.flatMap(item =>
      item.variants.map(variant =>
        toRow(variant, 'item', item.id, item.spaceId)
      )
    ),
    ...MOVING_DATA.boxPresets.map(box => toRow(box, 'box', null, 'etc')),
  ];
  const draft = {
    ...T01_DRAFT,
    dataVersion: MOVING_DATA.version,
    rows,
    boxState: 'entered',
    excludedByRowId: {},
  };

  const result = estimateDraft(
    draft,
    MOVING_DATA,
    {
      ...T01_REQUEST,
      vehicles: MOVING_DATA.vehicles,
      combinations: MOVING_DATA.combinations,
    },
    ['original']
  );

  assert.ok(result.plans[0].totalVolumeMm3 > 0);
  assert.equal(result.plans[0].combinations.length, 8);
  assert.equal(
    result.plans[0].combinations.some(({ status }) => status === 'error'),
    false
  );
});
