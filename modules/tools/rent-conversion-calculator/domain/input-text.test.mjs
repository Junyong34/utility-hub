import assert from 'node:assert/strict';
import test from 'node:test';

import {
  parseAmountText,
  parseRateText,
  sanitizeAmountText,
  sanitizeRateText,
} from './input-text.ts';

test('amount_field_keeps_digits_only_when_user_types_commas_or_units', () => {
  assert.equal(sanitizeAmountText('300,000,000원'), '300000000');
  assert.equal(sanitizeAmountText('-00500'), '500');
  assert.equal(sanitizeAmountText('0'), '0');
  assert.equal(sanitizeAmountText(''), '');
});

test('rate_field_keeps_two_decimals_when_user_types_more', () => {
  assert.equal(sanitizeRateText('5.259%'), '5.25');
  assert.equal(sanitizeRateText('5.'), '5.');
  assert.equal(sanitizeRateText('-5'), '5');
  assert.equal(sanitizeRateText('abc'), '');
});

test('empty_text_means_no_value', () => {
  assert.equal(parseAmountText(''), null);
  assert.equal(parseRateText(''), null);
  assert.equal(parseAmountText('0'), 0);
  assert.equal(parseRateText('5.'), 5);
});
