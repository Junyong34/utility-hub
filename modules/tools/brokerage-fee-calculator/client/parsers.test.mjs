import assert from 'node:assert/strict';
import test from 'node:test';

import { DEFAULT_BROKERAGE_FEE_QUERY } from '../public.ts';
import { BROKERAGE_FEE_QUERY_PARSERS } from './parsers.ts';

function parseQuery(query) {
  const params = new URLSearchParams(query);
  return Object.fromEntries(
    Object.entries(BROKERAGE_FEE_QUERY_PARSERS).map(([key, parser]) => [
      key,
      parser.parseServerSide(params.get(key) ?? undefined),
    ])
  );
}

test('url_query_missing_uses_default_brokerage_fee_query', () => {
  assert.deepEqual(parseQuery(''), DEFAULT_BROKERAGE_FEE_QUERY);
});

test('shared_link_restores_all_brokerage_inputs_when_url_has_query', () => {
  assert.deepEqual(
    parseQuery(
      'dealType=monthly&amount=700000000&deposit=10000000&monthlyRent=350000&taxType=simplified'
    ),
    {
      dealType: 'monthly',
      amount: '700000000',
      deposit: '10000000',
      monthlyRent: '350000',
      taxType: 'simplified',
    }
  );

  assert.deepEqual(parseQuery('dealType=jeonse&amount=&taxType=unknown'), {
    ...DEFAULT_BROKERAGE_FEE_QUERY,
    dealType: 'jeonse',
    amount: '',
    taxType: 'unknown',
  });
});

test('tampered_values_fall_back_to_defaults_when_url_is_invalid', () => {
  assert.deepEqual(
    parseQuery(
      'dealType=lease&amount=abc&deposit=-1000&monthlyRent=999999999999&taxType=exempt'
    ),
    DEFAULT_BROKERAGE_FEE_QUERY
  );
});
