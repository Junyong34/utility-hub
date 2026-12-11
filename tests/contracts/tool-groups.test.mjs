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
