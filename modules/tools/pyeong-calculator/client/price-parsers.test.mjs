import assert from 'node:assert/strict';
import test from 'node:test';

import { PYEONG_PRICE_QUERY_PARSERS } from './price-parsers.ts';

function parseQuery(query) {
  const params = new URLSearchParams(query);
  return Object.fromEntries(
    Object.entries(PYEONG_PRICE_QUERY_PARSERS).map(([key, parser]) => [
      key,
      parser.parseServerSide(params.get(key) ?? undefined),
    ])
  );
}

const EMPTY_PRICE = {
  priceMode: 'unit',
  price: '',
  pyeongPrice: '',
  basis: 'supply',
};

test('price_stays_empty_when_shared_link_predates_price_input', () => {
  assert.deepEqual(parseQuery('unit=pyeong&area=25&supply=112.5'), EMPTY_PRICE);
});

test('shared_link_restores_unit_price_and_basis_when_url_has_price_query', () => {
  assert.deepEqual(
    parseQuery(
      'priceMode=total&price=800000000&pyeongPrice=25000000&basis=exclusive'
    ),
    {
      priceMode: 'total',
      price: '800000000',
      pyeongPrice: '25000000',
      basis: 'exclusive',
    }
  );
});

test('price_falls_back_to_empty_when_url_is_tampered', () => {
  assert.deepEqual(
    parseQuery('priceMode=x&price=abc&pyeongPrice=&basis=roof'),
    EMPTY_PRICE
  );
});
