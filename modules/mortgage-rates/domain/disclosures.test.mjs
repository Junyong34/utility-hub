import assert from 'node:assert/strict';
import test from 'node:test';

import {
  deriveBankDisclosureTable,
  sortDisclosuresByBank,
  upsertDisclosures,
} from './disclosures.ts';

const source = { id: 'sample', name: '예시', isSample: true };

function rate(
  bankCode,
  bankName,
  rateType,
  minRate,
  maxRate,
  month = '2026-11'
) {
  return {
    bankCode,
    bankName,
    repaymentType: 'installment',
    rateType,
    minRate,
    maxRate,
    disclosureMonth: month,
    source,
  };
}

test('corrected_disclosure_replaces_same_bank_rate_type_and_month', () => {
  assert.deepEqual(
    upsertDisclosures(
      [rate('001', '예시은행 가', 'fixed', 3.5, 5.0)],
      [rate('001', '예시은행 가', 'fixed', 3.6, 5.1)]
    ),
    [rate('001', '예시은행 가', 'fixed', 3.6, 5.1)]
  );
});

test('repayment_types_of_one_bank_are_kept_separately_installment_first', () => {
  const installment = rate('001', '예시은행 가', 'variable', 4.2, 5.4);
  const bullet = { ...installment, repaymentType: 'bullet', minRate: 4.6 };

  assert.deepEqual(
    deriveBankDisclosureTable([bullet, installment], source, '2026-12-10').rows,
    [installment, bullet]
  );
});

test('disclosures_with_different_months_are_kept_separately', () => {
  assert.equal(
    upsertDisclosures([
      rate('001', '예시은행 가', 'fixed', 3.5, 5.0, '2026-10'),
      rate('001', '예시은행 가', 'fixed', 3.6, 5.1, '2026-11'),
    ]).length,
    2
  );
});

test('unlisted_banks_are_ordered_by_korean_name_regardless_of_rates', () => {
  const sorted = sortDisclosuresByBank([
    rate('003', '예시은행 다', 'variable', 2.0, 3.0),
    rate('001', '예시은행 가', 'variable', 9.0, 9.9),
    rate('002', '예시은행 나', 'fixed', 1.0, 1.5),
    rate('001', '예시은행 가', 'fixed', 9.5, 9.9),
  ]);

  assert.deepEqual(
    sorted.map(row => `${row.bankName}/${row.rateType}`),
    [
      '예시은행 가/fixed',
      '예시은행 가/variable',
      '예시은행 나/fixed',
      '예시은행 다/variable',
    ]
  );
});

test('disclosure_table_shows_only_latest_month_per_bank', () => {
  const table = deriveBankDisclosureTable(
    [
      rate('001', '예시은행 가', 'fixed', 3.5, 5.0, '2026-10'),
      rate('001', '예시은행 가', 'fixed', 3.6, 5.1, '2026-11'),
      rate('002', '예시은행 나', 'fixed', 3.7, 5.2, '2026-11'),
    ],
    source,
    '2026-12-10'
  );

  assert.deepEqual(
    {
      rows: table.rows.map(row => `${row.bankCode}@${row.disclosureMonth}`),
      latestDisclosureMonth: table.latestDisclosureMonth,
      freshness: table.freshness,
    },
    {
      rows: ['001@2026-11', '002@2026-11'],
      latestDisclosureMonth: '2026-11',
      freshness: 'fresh',
    }
  );
});

test('empty_disclosure_table_is_missing', () => {
  const table = deriveBankDisclosureTable([], source, '2026-12-10');
  assert.deepEqual(
    [table.rows, table.latestDisclosureMonth, table.freshness],
    [[], null, 'missing']
  );
});
