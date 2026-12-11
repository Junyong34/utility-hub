import assert from 'node:assert/strict';
import test from 'node:test';

import {
  isAmountText,
  parseAmountText,
  sanitizeAmountText,
} from '../public.ts';

test('금액 텍스트 정제는 숫자만 남기고 11자리로 제한한다', () => {
  assert.equal(sanitizeAmountText('0050,000,000원'), '50000000');
  assert.equal(sanitizeAmountText('00500,000,000원'), '500000000');
  assert.equal(sanitizeAmountText('1234567890123'), '12345678901');
  assert.equal(sanitizeAmountText(''), '');
});

test('금액 텍스트 검증 및 파싱은 빈 값과 유효한 숫자만 허용한다', () => {
  assert.equal(isAmountText(''), true);
  assert.equal(isAmountText('500000000'), true);
  assert.equal(isAmountText('abc'), false);
  assert.equal(isAmountText('123456789012'), false);
  assert.equal(parseAmountText(''), null);
  assert.equal(parseAmountText('300000000'), 300_000_000);
});
