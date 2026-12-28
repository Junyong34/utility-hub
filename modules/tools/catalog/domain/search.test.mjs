import assert from 'node:assert/strict';
import test from 'node:test';

import { listToolsByGroup } from './catalog.ts';
import { searchToolGroups } from './search.ts';

const search = query =>
  searchToolGroups(listToolsByGroup(), query).flatMap(group =>
    group.tools.map(tool => tool.id)
  );

test('복비로 찾으면 중개보수 계산기가 한 번만 나온다', () => {
  const results = search('복비');

  assert.equal(results[0], 'brokerage-fee-calculator');
  assert.equal(
    results.filter(id => id === 'brokerage-fee-calculator').length,
    1
  );
});

test('대출로 찾으면 이름이 대출로 시작하는 계산기가 설명만 맞은 도구보다 먼저 나온다', () => {
  assert.equal(search('대출')[0], 'loan-calculator');
});

test('대출이자로 찾으면 대출 계산기가 먼저 나온다', () => {
  assert.equal(search('대출이자')[0], 'loan-calculator');
  assert.equal(search('대출 이자')[0], 'loan-calculator');
});

test('잔금으로 찾으면 주택 구입 비용 계산기가 나온다', () => {
  assert.equal(search('잔금')[0], 'home-buying-funds-calculator');
});

test('검색어의 띄어쓰기와 대소문자가 달라도 같은 결과를 낸다', () => {
  assert.deepEqual(search('중개 보수'), search('중개보수'));
  assert.deepEqual(search('dsr'), search('DSR'));
});

test('맞는 도구가 없으면 빈 결과를 낸다', () => {
  assert.deepEqual(search('존재하지않는도구'), []);
});
