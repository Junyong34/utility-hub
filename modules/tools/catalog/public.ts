import {
  TOOL_CONFIGS,
  TOOL_GROUPS,
  TOOL_MANIFESTS,
  TOOL_SECTIONS,
  getAllToolConfigs,
  getToolConfig,
  getToolCount,
  getToolShareText,
  getToolTitle,
  getToolsByCategory,
  isValidToolId,
  listToolItems,
  listToolNavigationItems,
  listToolsByGroup,
  listToolsPageGroups,
  type ToolGroup,
  type ToolGroupId,
  type ToolGroupWithTools,
  type ToolId,
  type ToolSectionId,
} from './domain/catalog.ts';

export function getToolGroupWithTools(
  groupId: ToolGroupId
): ToolGroupWithTools | null {
  return listToolsByGroup().find(group => group.id === groupId) ?? null;
}

export {
  TOOL_CONFIGS,
  TOOL_GROUPS,
  TOOL_MANIFESTS,
  TOOL_SECTIONS,
  getAllToolConfigs,
  getToolConfig,
  getToolCount,
  getToolShareText,
  getToolTitle,
  getToolsByCategory,
  isValidToolId,
  listToolItems,
  listToolNavigationItems,
  listToolsByGroup,
  listToolsPageGroups,
};
export type {
  ToolGroup,
  ToolGroupId,
  ToolGroupWithTools,
  ToolId,
  ToolSectionId,
};
export {
  TOOLS_MAIN_LABEL,
  TOOLS_MAIN_URL,
  getToolBreadcrumbItems,
  getToolStructuredDataBreadcrumbs,
  getToolsMainBreadcrumbItems,
} from './domain/breadcrumb.ts';
export {
  groupToolNavigationItems,
  type GroupedToolNavigation,
  type GroupedToolNavigationSection,
  type ToolNavigationGroupDefinition,
} from './domain/switcher-order.ts';
export type {
  ToolCategory,
  ToolConfig,
  ToolFAQItem,
  ToolHowToStep,
  ToolListItem,
  ToolManifest,
  ToolNavigationItem,
} from '../../../shared/contracts/tool-manifest.ts';
export type { BreadcrumbLink } from '../../../shared/contracts/navigation.ts';
