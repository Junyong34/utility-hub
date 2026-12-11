import test from 'node:test';
import assert from 'node:assert/strict';

import {
  PLANNER_BANK_OPTIONS,
  filterPlannerBanks,
  getBankChoice,
  getBankSymbolCode,
} from '../public.ts';

test('은행 선택은 목록에 있는 이름만 목록 값으로 본다', () => {
  for (const bank of PLANNER_BANK_OPTIONS) {
    assert.equal(getBankChoice(bank), 'listed');
  }
});

test('은행 선택은 줄여 쓴 이름을 목록 은행으로 바꾸지 않고 직접 입력으로 본다', () => {
  assert.deepEqual(['농협', '국민', '신한', ' 신한은행'].map(getBankChoice), [
    'custom',
    'custom',
    'custom',
    'custom',
  ]);
});

test('은행 선택은 값이 없으면 고르지 않은 상태다', () => {
  assert.equal(getBankChoice(''), 'empty');
});

test('은행 검색은 이름 일부·공백·영문 대소문자·별칭으로 일치하는 은행을 찾는다', () => {
  assert.deepEqual(filterPlannerBanks(''), PLANNER_BANK_OPTIONS);
  assert.deepEqual(filterPlannerBanks('카뱅'), ['카카오뱅크']);
  assert.deepEqual(filterPlannerBanks('대구은행'), ['iM뱅크']);
  assert.deepEqual(filterPlannerBanks('kb 국민'), ['KB국민은행']);
  assert.deepEqual(filterPlannerBanks('농협'), ['NH농협은행', '지역농협·축협']);
  assert.deepEqual(filterPlannerBanks('존재하지않는은행'), []);
});

test('심볼 이미지가 있는 주요 은행은 금융회사 코드를 돌려주고 없으면 null이다', () => {
  assert.equal(getBankSymbolCode('신한은행'), '0011625');
  assert.equal(getBankSymbolCode('KB국민은행'), '0010927');
  assert.equal(getBankSymbolCode('우체국'), null);
});
