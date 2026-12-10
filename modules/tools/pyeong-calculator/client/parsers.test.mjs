import assert from 'node:assert/strict';
import test from 'node:test';

import { PYEONG_QUERY_PARSERS } from './parsers.ts';

function parseQuery(query) {
  const params = new URLSearchParams(query);
  return Object.fromEntries(
    Object.entries(PYEONG_QUERY_PARSERS).map(([key, parser]) => [
      key,
      parser.parseServerSide(params.get(key) ?? undefined),
    ])
  );
}

test('calculator_opens_with_84sqm_example_when_url_has_no_query', () => {
  assert.deepEqual(parseQuery(''), { unit: 'sqm', area: '84', supply: '' });
});

test('shared_link_restores_unit_area_and_supply_when_url_has_query', () => {
  assert.deepEqual(parseQuery('unit=pyeong&area=25&supply=112.5'), {
    unit: 'pyeong',
    area: '25',
    supply: '112.5',
  });
});

test('unknown_unit_and_garbage_area_fall_back_to_defaults_when_url_is_tampered', () => {
  assert.deepEqual(parseQuery('unit=acre&area=abc'), {
    unit: 'sqm',
    area: '84',
    supply: '',
  });
});
