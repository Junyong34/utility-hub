import assert from 'node:assert/strict';
import test from 'node:test';

import { normalizeFinlifeDisclosures } from './finlife.ts';

const option = overrides => ({
  dcls_month: '202611',
  fin_co_no: '1',
  mrtg_type: 'A',
  rpay_type: 'D',
  lend_rate_type: 'C',
  lend_rate_min: 4.5,
  lend_rate_max: 5.5,
  ...overrides,
});
const row = overrides => ({
  bankCode: '1',
  bankName: '케이뱅크',
  repaymentType: 'installment',
  rateType: 'variable',
  minRate: 4.5,
  maxRate: 5.5,
  disclosureMonth: '2026-11',
  ...overrides,
});
const baseList = [{ fin_co_no: '1', kor_co_nm: '주식회사 케이뱅크' }];

test('bank_products_merge_into_lowest_min_and_highest_max_per_rate_type', () => {
  const optionList = [
    option({}),
    option({ lend_rate_min: 4.2, lend_rate_max: 5.1 }),
    option({ lend_rate_type: 'F', lend_rate_min: 5, lend_rate_max: 6 }),
  ];

  assert.deepEqual(
    normalizeFinlifeDisclosures({ baseList, optionList }, 'mortgage'),
    [row({ rateType: 'fixed', minRate: 5, maxRate: 6 }), row({ minRate: 4.2 })]
  );
});

test('mortgage_rates_exclude_non_apartment_and_undisclosed_options', () => {
  const optionList = [
    option({}),
    option({ mrtg_type: 'E', lend_rate_min: 1 }),
    option({ lend_rate_min: null, lend_rate_max: 9 }),
  ];

  assert.deepEqual(
    normalizeFinlifeDisclosures({ baseList, optionList }, 'mortgage'),
    [row({})]
  );
});

test('each_repayment_type_is_kept_separately_from_the_latest_month_only', () => {
  const optionList = [
    option({ rpay_type: 'S' }),
    option({ rpay_type: 'S', dcls_month: '202610', lend_rate_min: 1 }),
    option({ rpay_type: 'D', lend_rate_min: 4.1 }),
  ];

  assert.deepEqual(
    normalizeFinlifeDisclosures({ baseList, optionList }, 'jeonse'),
    [row({ repaymentType: 'bullet' }), row({ minRate: 4.1 })]
  );
});
