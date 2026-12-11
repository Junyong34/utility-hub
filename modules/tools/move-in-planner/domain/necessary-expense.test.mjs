import test from 'node:test';
import assert from 'node:assert/strict';

import {
  classifyNecessaryExpense,
  NECESSARY_EXPENSE_SOURCE,
} from '../public.ts';

test('취득세 및 부가세목은 증빙 보관 대상과 납부확인서 안내를 반환한다', () => {
  for (const label of [
    '취득세',
    '취득세 등등 세금 처리 비용',
    '지방교육세',
    '농어촌특별세',
  ]) {
    const result = classifyNecessaryExpense(label);
    assert.equal(result.eligible, true, label);
    assert.equal(result.category, 'acquisition-tax', label);
    assert.equal(result.badgeLabel, '증빙 보관', label);
    assert.match(result.guidance ?? '', /납부확인서/);
  }
});

test('매매계약서 인지세는 인정하고 대출약정 인지세는 제외한다', () => {
  for (const label of ['인지세', '매매계약서 인지세', '매매 인지대']) {
    const result = classifyNecessaryExpense(label);
    assert.equal(result.eligible, true, label);
    assert.equal(result.category, 'stamp-tax', label);
    assert.equal(result.badgeLabel, '증빙 보관', label);
    assert.match(result.guidance ?? '', /대출약정 인지세는 제외/);
  }

  for (const excluded of [
    '인지세(대출약정)',
    '대출약정 인지세',
    '대출 인지세',
    '금전소비대차 인지세',
  ]) {
    const result = classifyNecessaryExpense(excluded);
    assert.equal(result.eligible, false, excluded);
    assert.equal(result.badgeLabel, null, excluded);
    assert.equal(result.guidance, null, excluded);
  }
});

test('소유권 이전 법무사 보수는 인정하고 근저당권 설정 비용은 제외한다', () => {
  for (const label of [
    '법무사 수수료',
    '법무사 보수',
    '법무사 비용',
    '소유권 이전 법무사 보수',
    '소유권이전등기 보수',
  ]) {
    const result = classifyNecessaryExpense(label);
    assert.equal(result.eligible, true, label);
    assert.equal(result.category, 'lawyer-fee', label);
    assert.equal(result.badgeLabel, '증빙 보관', label);
    assert.match(result.guidance ?? '', /근저당권 설정 비용은 제외/);
  }

  for (const excluded of [
    '근저당 설정 법무사 보수',
    '근저당권 설정 법무사 비용',
  ]) {
    const result = classifyNecessaryExpense(excluded);
    assert.equal(result.eligible, false, excluded);
    assert.equal(result.badgeLabel, null, excluded);
  }
});

test('국민주택채권 매각차손과 할인 손실은 인정하고 매입원금은 제외한다', () => {
  for (const label of [
    '국민주택채권',
    '국민주택채권 실부담액',
    '국민주택채권 매각차손',
    '국민주택채권 할인 손실',
    '채권 할인 손실',
  ]) {
    const result = classifyNecessaryExpense(label);
    assert.equal(result.eligible, true, label);
    assert.equal(result.category, 'national-housing-bond', label);
    assert.equal(result.badgeLabel, '증빙 보관', label);
    assert.match(result.guidance ?? '', /매각차손/);
  }

  const principalOnly = classifyNecessaryExpense('국민주택채권 매입원금');
  assert.equal(principalOnly.eligible, false);
  assert.equal(principalOnly.badgeLabel, null);
});

test('매수 중개보수·중개수수료·복비는 인정하고 임대차 중개보수는 제외한다', () => {
  for (const label of [
    '중개보수',
    '중개보수(복비)',
    '중개수수료',
    '복비',
    '매수 중개보수',
    '부동산 중개 수수료',
  ]) {
    const result = classifyNecessaryExpense(label);
    assert.equal(result.eligible, true, label);
    assert.equal(result.category, 'brokerage-fee', label);
    assert.equal(result.badgeLabel, '증빙 보관', label);
    assert.match(result.guidance ?? '', /적격증빙/);
  }

  for (const leaseFee of ['전세 중개보수', '월세 복비', '임대차 중개수수료']) {
    const result = classifyNecessaryExpense(leaseFee);
    assert.equal(result.eligible, false, leaseFee);
    assert.equal(result.badgeLabel, null, leaseFee);
  }
});

test('이사·청소·줄눈·설치 등 단순 소비·유지 비용과 빈 값은 배지를 표시하지 않는다', () => {
  for (const label of [
    '',
    '   ',
    '이사비용',
    '이사 비용',
    '입주청소',
    '청소 비용',
    '줄눈',
    '에어컨 이전설치',
    '인터넷 설치',
    '인테리어 비용',
    '관리비예치금',
    '등록면허세',
    '예비비',
    '커튼',
  ]) {
    assert.deepEqual(
      classifyNecessaryExpense(label),
      {
        eligible: false,
        category: null,
        badgeLabel: null,
        guidance: null,
      },
      label
    );
  }
});

test('국세청·소득세법 근거 출처 문구가 포함되어 있다', () => {
  assert.match(NECESSARY_EXPENSE_SOURCE, /소득세법 제97조/);
  assert.match(NECESSARY_EXPENSE_SOURCE, /시행령 제163조/);
});
