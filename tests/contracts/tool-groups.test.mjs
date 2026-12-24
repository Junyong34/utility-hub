import assert from 'node:assert/strict';
import test from 'node:test';

import {
  TOOL_GROUPS,
  TOOL_MANIFESTS,
  TOOL_SECTIONS,
  listToolItems,
  listToolsByGroup,
} from '../../modules/tools/catalog/public.ts';

test('등록된 모든 도구는 정확히 한 그룹에 속하고 미등록 id는 그룹에 없다', () => {
  assert.deepEqual(
    TOOL_GROUPS.flatMap(group => group.toolIds).sort(),
    TOOL_MANIFESTS.map(manifest => manifest.id).sort()
  );
});

test('그룹 id는 중복되지 않는다', () => {
  const groupIds = TOOL_GROUPS.map(group => group.id);

  assert.deepEqual(groupIds, [...new Set(groupIds)]);
});

test('전월세 전환 계산기는 전세·월세 그룹에서 찾을 수 있다', () => {
  const renting = listToolsByGroup().find(group => group.id === 'renting');

  assert.equal(renting?.name, '전세·월세');
  assert.ok(
    renting.tools.some(tool => tool.id === 'rent-conversion-calculator')
  );
});

test('주택구입 정책대출 조건 확인은 대출·금리 그룹에 노출된다', () => {
  const loans = listToolsByGroup().find(group => group.id === 'loans-rates');
  assert.ok(
    loans?.tools.some(tool => tool.id === 'purchase-policy-loan-eligibility')
  );
});

test('전세자금대출 조건 확인은 전세·월세 그룹에 노출된다', () => {
  const renting = listToolsByGroup().find(group => group.id === 'renting');
  assert.ok(
    renting?.tools.some(tool => tool.id === 'jeonse-policy-loan-eligibility')
  );
});

test('같은 묶음의 그룹은 이어서 놓이고 모든 묶음에 표시 이름이 있다', () => {
  const sectionRuns = TOOL_GROUPS.map(group => group.section).filter(
    (section, index, sections) => section !== sections[index - 1]
  );

  assert.deepEqual(sectionRuns, Object.keys(TOOL_SECTIONS));
  for (const section of sectionRuns) {
    assert.ok(TOOL_SECTIONS[section].name);
  }
});

test('그룹별 목록은 빈 그룹을 빼고 그룹과 도구 순서대로 기존 목록 항목을 돌려준다', () => {
  const itemsById = new Map(listToolItems().map(item => [item.id, item]));

  assert.deepEqual(
    listToolsByGroup(),
    TOOL_GROUPS.filter(group => group.toolIds.length > 0).map(group => ({
      id: group.id,
      section: group.section,
      name: group.name,
      description: group.description,
      tools: group.toolIds.map(toolId => itemsById.get(toolId)),
    }))
  );
});

test('청약 그룹에서 가점 계산과 1순위 확인을 순서대로 찾을 수 있다', () => {
  const group = listToolsByGroup().find(group => group.id === 'subscription');
  assert.deepEqual(
    group?.tools.map(item => item.id),
    ['subscription-score-calculator', 'subscription-priority-checker']
  );
});

test('세금 그룹에서 증여세·상속세·양도세·보유세를 순서대로 확인한다', () => {
  const group = listToolsByGroup().find(group => group.id === 'taxes');
  assert.deepEqual(
    group?.tools.map(item => item.id),
    [
      'gift-tax-calculator',
      'inheritance-tax-calculator',
      'capital-gains-tax-calculator',
      'holding-tax-calculator',
    ]
  );
});

test('잔금·이사 그룹에서 이삿짐 톤수 계산기를 찾을 수 있다', () => {
  const group = listToolsByGroup().find(group => group.id === 'closing-moving');
  assert.deepEqual(
    group?.tools.map(item => item.id),
    ['moving-truck-calculator']
  );
});
