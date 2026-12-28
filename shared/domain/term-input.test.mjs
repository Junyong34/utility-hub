import assert from 'node:assert/strict';
import test from 'node:test';

import {
  monthsToTerm,
  normalizeExtraMonths,
  termToMonths,
  toShareableTerm,
} from './term-input.ts';

test('월 → 년 → 월로 바꿔도 1~600개월이 모두 그대로다', () => {
  for (let months = 1; months <= 600; months++) {
    const asYears = monthsToTerm(months, 'year');
    assert.equal(termToMonths(asYears, 'year'), months);
    assert.deepEqual(monthsToTerm(termToMonths(asYears, 'year'), 'month'), {
      value: months,
      extraMonths: 0,
    });
  }
});

test('23개월은 연 단위에서 1년 11개월로 나뉜다', () => {
  assert.deepEqual(monthsToTerm(23, 'year'), { value: 1, extraMonths: 11 });
});

test('1년이 안 되는 기간도 연 단위에서 사라지지 않는다', () => {
  assert.deepEqual(monthsToTerm(5, 'year'), { value: 0, extraMonths: 5 });
});

test('딱 떨어지지 않는 기간은 월 단위로 공유한다', () => {
  assert.deepEqual(toShareableTerm({ value: 1, extraMonths: 11 }, 'year'), {
    value: 23,
    unit: 'month',
  });
  assert.deepEqual(toShareableTerm({ value: 30, extraMonths: 0 }, 'year'), {
    value: 30,
    unit: 'year',
  });
});

test('저장된 나머지 개월이 범위를 벗어나거나 월 단위면 버린다', () => {
  assert.equal(normalizeExtraMonths(11, 'year'), 11);
  assert.deepEqual(
    [12, -1, 1.5, '3', undefined].map(value =>
      normalizeExtraMonths(value, 'year')
    ),
    [0, 0, 0, 0, 0]
  );
  assert.equal(normalizeExtraMonths(11, 'month'), 0);
});
