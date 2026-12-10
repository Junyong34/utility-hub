import assert from 'node:assert/strict';
import test from 'node:test';

import { compareBanks, groupByBankCategory } from './bank-groups.ts';

const bank = (bankCode, bankName) => ({ bankCode, bankName });

test('banks_are_grouped_commercial_internet_regional_special_then_unknown', () => {
  const banks = [
    bank('9999999', '새로운은행'),
    bank('0010030', '한국산업은행'),
    bank('0010017', '부산은행'),
    bank('0017801', '토스뱅크'),
    bank('0015130', '카카오뱅크'),
    bank('0010002', '한국스탠다드차타드은행'),
    bank('0011625', '신한은행'),
    bank('0010927', '국민은행'),
    bank('9999998', '가나은행'),
  ].sort(compareBanks);

  assert.deepEqual(
    groupByBankCategory(banks).map(({ name, items }) => [
      name,
      items.map(({ bankName }) => bankName),
    ]),
    [
      ['시중은행', ['국민은행', '신한은행', '한국스탠다드차타드은행']],
      ['인터넷전문은행', ['카카오뱅크', '토스뱅크']],
      ['지방은행', ['부산은행']],
      ['특수은행', ['한국산업은행']],
      ['기타', ['가나은행', '새로운은행']],
    ]
  );
});

test('bank_is_placed_by_code_after_renaming_and_by_name_when_code_is_unknown', () => {
  const groupOf = item => groupByBankCategory([item])[0].name;

  assert.equal(groupOf(bank('0010017', 'BNK부산은행')), '지방은행');
  assert.equal(groupOf(bank('1234567', '한국씨티은행')), '시중은행');
});
