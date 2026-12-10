import assert from 'node:assert/strict';
import test from 'node:test';

import { buildPyeongCalculatorHref } from './share-link.ts';

test('calculator_link_carries_area_when_sqm_area_is_given', () => {
  assert.equal(
    buildPyeongCalculatorHref({ area: '59', unit: 'sqm' }),
    '/tools/pyeong-calculator?area=59'
  );
});

test('calculator_link_carries_unit_when_input_is_pyeong', () => {
  assert.equal(
    buildPyeongCalculatorHref({ area: '25', unit: 'pyeong', supply: '' }),
    '/tools/pyeong-calculator?unit=pyeong&area=25'
  );
});

test('calculator_link_is_plain_path_when_nothing_is_entered', () => {
  assert.equal(
    buildPyeongCalculatorHref({ area: '  ' }),
    '/tools/pyeong-calculator'
  );
});
