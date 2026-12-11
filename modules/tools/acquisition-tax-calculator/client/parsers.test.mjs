import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ACQUISITION_TAX_QUERY_PARSERS,
  DEFAULT_ACQUISITION_TAX_QUERY,
  parseSalePriceText,
  sanitizeSalePriceText,
} from './parsers.ts';

function parseQuery(query) {
  const params = new URLSearchParams(query);
  return Object.fromEntries(
    Object.entries(ACQUISITION_TAX_QUERY_PARSERS).map(([key, parser]) => [
      key,
      parser.parseServerSide(params.get(key) ?? undefined),
    ])
  );
}

test('쿼리가 없으면 서울 강남구(11680)·6억·1주택 기본값으로 시작한다', () => {
  assert.deepEqual(parseQuery(''), DEFAULT_ACQUISITION_TAX_QUERY);
});

test('공유 URL 쿼리가 있으면 모든 입력값을 복원한다', () => {
  assert.deepEqual(
    parseQuery(
      'salePrice=900000000&regionCode=28185&isOver85m2=true&housesAfter=2&isFirstTime=false&isTempTwoHouse=true&acquisitionDate=2026-12-20&registrationDate=2026-12-28'
    ),
    {
      salePrice: '900000000',
      regionCode: '28185',
      isOver85m2: true,
      housesAfter: '2',
      isFirstTime: false,
      isTempTwoHouse: true,
      acquisitionDate: '2026-12-20',
      registrationDate: '2026-12-28',
    }
  );
});

test('유효하지 않은 쿼리 값은 기본값으로 안전하게 복구된다', () => {
  assert.deepEqual(
    parseQuery(
      'salePrice=abc&regionCode=99999&isOver85m2=maybe&housesAfter=9&isFirstTime=nope&isTempTwoHouse=invalid&acquisitionDate=2026-02-30&registrationDate=not-a-date'
    ),
    DEFAULT_ACQUISITION_TAX_QUERY
  );
});

test('빈 매매가 문자열은 유지하고 숫자 정규화 헬퍼가 동작한다', () => {
  assert.equal(parseQuery('salePrice=').salePrice, '');
  assert.equal(parseSalePriceText(''), 0);
  assert.equal(parseSalePriceText('800000000'), 800_000_000);
  assert.equal(sanitizeSalePriceText('00,800,000,000원'), '800000000');
});
