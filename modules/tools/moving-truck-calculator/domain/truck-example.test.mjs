import assert from 'node:assert/strict';
import test from 'node:test';

import { MOVING_DATA } from './data.ts';
import { estimateMovingTruck } from './estimate.ts';
import { normalizeInventory } from './inventory.ts';
import { T01_DRAFT, T01_REQUEST } from './test-fixtures.ts';
import { TRUCK_EXAMPLE } from './truck-example.ts';

function toRow({ itemId, name }, variantId) {
  const item = MOVING_DATA.items.find(({ id }) => id === itemId);
  const variant = item.variants.find(({ id }) => id === variantId);
  return {
    id: variant.id,
    kind: 'item',
    spaceId: item.spaceId,
    itemId,
    variantId,
    name,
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
  };
}

function estimateExample({ entries }) {
  const { ok, ...plan } = normalizeInventory(
    {
      ...T01_DRAFT,
      dataVersion: MOVING_DATA.version,
      rows: entries.map(entry => toRow(entry, entry.variant.id)),
      boxState: 'unknown',
      excludedByRowId: {},
    },
    MOVING_DATA,
    'original'
  );
  assert.equal(ok, true);
  delete plan.separateRowIds;
  const [result] = estimateMovingTruck({
    ...T01_REQUEST,
    checkBudget: 500_000,
    vehicles: MOVING_DATA.vehicles,
    combinations: MOVING_DATA.combinations,
    plans: [{ id: 'original', ...plan }],
  }).plans;
  return {
    volumeMm3: result.totalVolumeMm3,
    combinationId: result.recommendation.combinationId,
  };
}

for (const example of Object.values(TRUCK_EXAMPLE)) {
  test(`안내 글의 ‘${example.label}’ 예시는 실제 계산과 부피·차량이 같다`, () => {
    assert.deepEqual(estimateExample(example), {
      volumeMm3: example.volumeMm3,
      combinationId: example.combinationId,
    });
  });
}
