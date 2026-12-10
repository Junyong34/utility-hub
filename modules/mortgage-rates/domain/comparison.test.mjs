import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildRateAxis,
  groupRatesByBank,
  toAxisPercent,
} from './comparison.ts';

test('rate_axis_covers_every_range_on_half_point_steps', () => {
  const axis = buildRateAxis([
    { minRate: 4.32, maxRate: 5.52 },
    { minRate: 4.9, maxRate: 5.1 },
  ]);

  assert.deepEqual(axis, { min: 4, max: 6, ticks: [4, 4.5, 5, 5.5, 6] });
  assert.equal(toAxisPercent(5, axis), 50);
});

test('rate_axis_keeps_a_width_when_every_bank_discloses_one_rate', () => {
  assert.deepEqual(buildRateAxis([{ minRate: 5, maxRate: 5 }]), {
    min: 5,
    max: 5.5,
    ticks: [5, 5.5],
  });
  assert.equal(buildRateAxis([]), null);
});

test('banks_keep_table_order_and_mark_undisclosed_conditions', () => {
  const rate = (bankCode, repaymentType, rateType, minRate) => ({
    bankCode,
    bankName: `은행${bankCode}`,
    repaymentType,
    rateType,
    minRate,
    maxRate: 6,
  });
  const fixed = rate('A', 'installment', 'fixed', 5);
  const variable = rate('A', 'installment', 'variable', 4.8);
  const lower = rate('B', 'bullet', 'variable', 4);

  assert.deepEqual(groupRatesByBank({ rows: [fixed, variable, lower] }), [
    {
      bankCode: 'A',
      bankName: '은행A',
      rates: {
        installment: { fixed, variable },
        bullet: { fixed: null, variable: null },
      },
    },
    {
      bankCode: 'B',
      bankName: '은행B',
      rates: {
        installment: { fixed: null, variable: null },
        bullet: { fixed: null, variable: lower },
      },
    },
  ]);
});
