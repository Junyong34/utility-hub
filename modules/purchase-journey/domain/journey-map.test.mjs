import assert from 'node:assert/strict';
import test from 'node:test';

import { JOURNEY_STAGES } from './journey.ts';
import { MAP_PROPS, MAP_WIDTH, STAGE_COLUMNS } from './journey-map.ts';

test('stage_columns_fill_the_map_in_stage_order_without_gaps', () => {
  assert.equal(STAGE_COLUMNS.length, JOURNEY_STAGES.length);

  const end = STAGE_COLUMNS.reduce((edge, column) => {
    assert.ok(Math.abs(column.x - edge) < 0.001);
    return column.x + column.width;
  }, 0);
  assert.ok(Math.abs(end - MAP_WIDTH) < 0.001);
});

test('each_illustration_fits_entirely_inside_its_selectable_stage', () => {
  for (const prop of MAP_PROPS) {
    const { x, width } = STAGE_COLUMNS[prop.stageIndex];
    assert.ok(
      prop.x - prop.size / 2 >= x && prop.x + prop.size / 2 <= x + width,
      prop.id
    );
  }
});
