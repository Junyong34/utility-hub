import assert from 'node:assert/strict';
import test from 'node:test';

import { RENT_CONVERSION_QUERY_PARSERS } from './parsers.ts';

const DEFAULTS = {
  mode: 'to-rent',
  jeonse: '300000000',
  keep: '100000000',
  deposit: '100000000',
  rent: '500000',
  change: 'up',
  amount: '50000000',
  rate: '5.25',
};

function parseQuery(query) {
  const params = new URLSearchParams(query);
  return Object.fromEntries(
    Object.entries(RENT_CONVERSION_QUERY_PARSERS).map(([key, parser]) => [
      key,
      parser.parseServerSide(params.get(key) ?? undefined),
    ])
  );
}

test('calculator_opens_with_example_at_legal_cap_when_url_has_no_query', () => {
  assert.deepEqual(parseQuery(''), DEFAULTS);
});

test('shared_link_restores_every_input_when_url_has_query', () => {
  assert.deepEqual(
    parseQuery(
      'mode=adjust&jeonse=200000000&keep=0&deposit=70000000&rent=800000&change=down&amount=10000000&rate=4.5'
    ),
    {
      mode: 'adjust',
      jeonse: '200000000',
      keep: '0',
      deposit: '70000000',
      rent: '800000',
      change: 'down',
      amount: '10000000',
      rate: '4.5',
    }
  );
});

test('tampered_values_fall_back_to_defaults_when_url_is_invalid', () => {
  assert.deepEqual(
    parseQuery(
      'mode=sell&jeonse=abc&keep=-1&deposit=1e9&rent=12.5&change=left&amount=999999999999&rate=-3'
    ),
    DEFAULTS
  );
});

test('rate_falls_back_to_legal_cap_when_url_rate_is_not_a_plain_percent', () => {
  for (const rate of ['abc', '5.255', '5,25', '1e2', 'NaN']) {
    assert.equal(parseQuery(`rate=${rate}`).rate, '5.25');
  }
});
