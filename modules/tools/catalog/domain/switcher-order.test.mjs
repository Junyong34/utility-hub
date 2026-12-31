import assert from 'node:assert/strict';
import test from 'node:test';

import {
  TOOL_GROUPS,
  groupToolNavigationItems,
  listToolNavigationItems,
} from '../public.ts';
import { groupToolNavigationItems as directGroupToolNavigationItems } from './switcher-order.ts';

const loanTools = [
  'mortgage-limit-calculator',
  'dsr-calculator',
  'loan-calculator',
  'mortgage-refinance-calculator',
  'purchase-policy-loan-eligibility',
];

test('현재 도구가 속한 그룹을 currentGroup으로 우선 분리하고 나머지 그룹은 TOOL_GROUPS 순서로 뒤에 둔다', () => {
  const items = listToolNavigationItems();
  const result = groupToolNavigationItems(items, 'dsr-calculator');

  assert.equal(result.currentGroup?.groupId, 'loans-rates');
  assert.equal(result.currentGroup?.groupName, '대출·금리');
  assert.deepEqual(
    result.currentGroup?.items.map(item => item.id),
    loanTools
  );

  assert.deepEqual(
    result.otherGroups.map(group => group.groupId),
    [
      'purchase-costs',
      'closing-moving',
      'renting',
      'subscription',
      'taxes',
      'living',
    ]
  );
  assert.equal(
    result.otherGroups.some(group => group.groupId === 'loans-rates'),
    false
  );
});

test('그룹 내부 도구 순서는 입력 items 순서가 아니라 그룹 toolIds 순서를 따른다', () => {
  const items = [...listToolNavigationItems()].reverse();
  const result = groupToolNavigationItems(items, 'loan-calculator');

  assert.deepEqual(
    result.currentGroup?.items.map(item => item.id),
    loanTools
  );

  const purchaseGroup = result.otherGroups.find(
    group => group.groupId === 'purchase-costs'
  );
  assert.deepEqual(
    purchaseGroup?.items.map(item => item.id),
    [
      'affordable-home-price-calculator',
      'pyeong-calculator',
      'home-buying-funds-calculator',
      'acquisition-tax-calculator',
      'brokerage-fee-calculator',
      'rental-yield-calculator',
      'jeonse-vs-purchase-calculator',
    ]
  );
  const renting = result.otherGroups.find(group => group.groupId === 'renting');
  assert.deepEqual(
    renting?.items.map(item => item.id),
    [
      'rent-conversion-calculator',
      'rent-tax-credit-calculator',
      'jeonse-guarantee-calculator',
      'jeonse-policy-loan-eligibility',
    ]
  );
});

test('생활 도구에 속한 도구를 선택하면 생활 도구 그룹이 currentGroup이 되고 부동산 그룹 6개가 순서대로 뒤따른다', () => {
  const items = listToolNavigationItems();
  const result = groupToolNavigationItems(items, 'lotto');

  assert.equal(result.currentGroup?.groupId, 'living');
  assert.deepEqual(
    result.currentGroup?.items.map(item => item.id),
    ['savings-calculator', 'lotto', 'claw-machine-game', 'last-digit-game']
  );
  assert.deepEqual(
    result.otherGroups.map(group => group.groupId),
    [
      'purchase-costs',
      'loans-rates',
      'closing-moving',
      'renting',
      'subscription',
      'taxes',
    ]
  );
});

test('등록되지 않았거나 그룹에 없는 currentToolId이면 currentGroup은 null이고 모든 그룹이 정의 순서대로 유지된다', () => {
  const items = listToolNavigationItems();

  for (const unknownId of ['unknown-tool', 'move-in-planner', '']) {
    const result = groupToolNavigationItems(items, unknownId);

    assert.equal(result.currentGroup, null);
    assert.deepEqual(
      result.otherGroups.map(group => group.groupId),
      TOOL_GROUPS.filter(group => group.toolIds.length > 0).map(
        group => group.id
      )
    );
  }
});

test('그룹에 속하지 않은 추가 도구가 있으면 기타 도구 섹션으로 뒤에 보존되고 빈 그룹은 제외된다', () => {
  const baseItems = listToolNavigationItems().filter(
    item =>
      item.id === 'pyeong-calculator' ||
      item.id === 'home-buying-funds-calculator' ||
      item.id === 'dsr-calculator'
  );
  const customUngrouped = {
    id: 'custom-planner',
    name: '커스텀 플래너',
    shortName: '커스텀 플래너',
    category: 'utility',
    href: '/tools/custom-planner',
  };

  const result = groupToolNavigationItems(
    [...baseItems, customUngrouped],
    'dsr-calculator'
  );

  assert.equal(result.currentGroup?.groupId, 'loans-rates');
  assert.deepEqual(
    result.currentGroup?.items.map(item => item.id),
    ['dsr-calculator']
  );

  assert.deepEqual(
    result.otherGroups.map(group => ({
      groupId: group.groupId,
      ids: group.items.map(item => item.id),
    })),
    [
      {
        groupId: 'purchase-costs',
        ids: ['pyeong-calculator', 'home-buying-funds-calculator'],
      },
      {
        groupId: 'other',
        ids: ['custom-planner'],
      },
    ]
  );
});

test('빈 목록과 중복 도구 입력을 안전하게 처리한다', () => {
  assert.deepEqual(groupToolNavigationItems([], 'dsr-calculator'), {
    currentGroup: null,
    otherGroups: [],
  });

  const dsr = listToolNavigationItems().find(
    item => item.id === 'dsr-calculator'
  );
  const loan = listToolNavigationItems().find(
    item => item.id === 'loan-calculator'
  );
  assert.ok(dsr);
  assert.ok(loan);

  const customGroups = [
    {
      id: 'primary',
      name: '주 그룹',
      toolIds: ['dsr-calculator', 'loan-calculator'],
    },
    {
      id: 'duplicate-group',
      name: '중복 그룹',
      toolIds: ['dsr-calculator'],
    },
  ];

  const deduped = directGroupToolNavigationItems(
    [dsr, dsr, loan],
    'dsr-calculator',
    customGroups
  );

  assert.equal(deduped.currentGroup?.items.length, 2);
  assert.deepEqual(deduped.otherGroups, []);
});
