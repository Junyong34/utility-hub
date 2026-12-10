import assert from 'node:assert/strict';
import test from 'node:test';

import { sanitizeAreaText } from './input-text.ts';

test('area_text_keeps_only_digits_commas_and_dots_when_user_types_other_characters', () => {
  assert.equal(sanitizeAreaText('84㎡ abc'), '84');
  assert.equal(sanitizeAreaText('1,234.5'), '1,234.5');
});

test('area_text_is_capped_at_twelve_characters_when_input_is_too_long', () => {
  assert.equal(sanitizeAreaText('1234567890123456'), '123456789012');
});
