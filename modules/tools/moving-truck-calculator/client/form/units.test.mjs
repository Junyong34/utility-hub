import assert from 'node:assert/strict';
import test from 'node:test';

import {
  convertLengthText,
  formatLengthInput,
  formatWeightInput,
  parseLength,
  parseQuantity,
  parseWeight,
} from './units.ts';

const ok = value => ({ ok: true, value });
const fail = reason => ({ ok: false, reason });

test('cm는 소수 첫째 자리까지 받아 오차 없이 mm로 바꾼다', () => {
  assert.deepEqual(
    ['100', '100.1', '0.1', '1000', '1,000', ' 57.3 '].map(text =>
      parseLength(text, 'cm')
    ),
    [1000, 1001, 1, 10_000, 10_000, 573].map(ok)
  );
});

test('치수의 빈칸, 잘못된 글자, 범위 밖 값을 구분해 알린다', () => {
  assert.deepEqual(
    [
      parseLength('', 'cm'),
      parseLength('10.25', 'cm'),
      parseLength('10.5', 'mm'),
      parseLength('-3', 'mm'),
      parseLength('1e3', 'mm'),
      parseLength('0', 'mm'),
      parseLength('10001', 'mm'),
    ],
    [
      fail('required'),
      fail('invalid-number'),
      fail('invalid-number'),
      fail('invalid-number'),
      fail('invalid-number'),
      fail('out-of-range'),
      fail('out-of-range'),
    ]
  );
});

test('모든 허용 치수는 단위를 오가도 같은 값으로 돌아온다', () => {
  for (let mm = 1; mm <= 10_000; mm += 1) {
    const cm = convertLengthText(String(mm), 'mm', 'cm');
    assert.equal(convertLengthText(cm, 'cm', 'mm'), String(mm));
    assert.deepEqual(parseLength(formatLengthInput(mm, 'cm'), 'cm'), ok(mm));
  }
});

test('고치는 중인 잘못된 글자는 단위를 바꿔도 남는다', () => {
  assert.equal(convertLengthText('12a', 'cm', 'mm'), '12a');
  assert.equal(convertLengthText('', 'cm', 'mm'), '');
});

test('무게는 kg 소수 셋째 자리까지 g로 바꾸고 빈칸은 미상으로 둔다', () => {
  assert.deepEqual(
    ['250.001', '0.29', '10000', '', '0', '10000.001', '1.0001', '가벼움'].map(
      parseWeight
    ),
    [
      ok(250_001),
      ok(290),
      ok(10_000_000),
      ok(null),
      fail('out-of-range'),
      fail('out-of-range'),
      fail('invalid-number'),
      fail('invalid-number'),
    ]
  );
  assert.equal(formatWeightInput(250_001), '250.001');
  assert.equal(formatWeightInput(null), '');
});

test('수량은 범위 안의 정수만 받는다', () => {
  const limit = { min: 1, max: 200 };
  assert.deepEqual(
    ['1', '200', '', '0', '201', '1.5'].map(text => parseQuantity(text, limit)),
    [
      ok(1),
      ok(200),
      fail('required'),
      fail('out-of-range'),
      fail('out-of-range'),
      fail('invalid-number'),
    ]
  );
});
