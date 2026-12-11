import type { ToolNavigationItem } from '../../../../shared/contracts/tool-manifest.ts';
import { TOOL_GROUPS } from './catalog.ts';

export interface ToolNavigationGroupDefinition {
  id: string;
  name: string;
  toolIds: readonly string[];
}

export interface GroupedToolNavigationSection {
  groupId: string;
  groupName: string;
  items: ToolNavigationItem[];
}

export interface GroupedToolNavigation {
  currentGroup: GroupedToolNavigationSection | null;
  otherGroups: GroupedToolNavigationSection[];
}

const OTHER_GROUP_ID = 'other';
const OTHER_GROUP_NAME = '기타 도구';

/**
 * 도구 전환 드롭다운에서 현재 도구가 속한 그룹을 최상단(`currentGroup`)에 두고,
 * 나머지 그룹은 정의 순서(`otherGroups`)대로 분리한다.
 */
export function groupToolNavigationItems(
  items: readonly ToolNavigationItem[],
  currentToolId: string,
  groups: readonly ToolNavigationGroupDefinition[] = TOOL_GROUPS
): GroupedToolNavigation {
  if (items.length === 0) {
    return {
      currentGroup: null,
      otherGroups: [],
    };
  }

  const itemsById = new Map<string, ToolNavigationItem>();
  for (const item of items) {
    if (!itemsById.has(item.id)) {
      itemsById.set(item.id, item);
    }
  }

  const assignedIds = new Set<string>();
  let currentGroup: GroupedToolNavigationSection | null = null;
  const otherGroups: GroupedToolNavigationSection[] = [];

  for (const group of groups) {
    const groupItems: ToolNavigationItem[] = [];

    for (const toolId of group.toolIds) {
      const item = itemsById.get(toolId);
      if (item && !assignedIds.has(item.id)) {
        groupItems.push(item);
        assignedIds.add(item.id);
      }
    }

    if (groupItems.length === 0) {
      continue;
    }

    const section: GroupedToolNavigationSection = {
      groupId: group.id,
      groupName: group.name,
      items: groupItems,
    };

    if (currentGroup === null && group.toolIds.includes(currentToolId)) {
      currentGroup = section;
    } else {
      otherGroups.push(section);
    }
  }

  const ungroupedItems: ToolNavigationItem[] = [];
  for (const item of items) {
    if (!assignedIds.has(item.id)) {
      ungroupedItems.push(item);
      assignedIds.add(item.id);
    }
  }

  if (ungroupedItems.length > 0) {
    otherGroups.push({
      groupId: OTHER_GROUP_ID,
      groupName: OTHER_GROUP_NAME,
      items: ungroupedItems,
    });
  }

  return {
    currentGroup,
    otherGroups,
  };
}
