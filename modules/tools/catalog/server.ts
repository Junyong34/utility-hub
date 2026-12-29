import type { Metadata } from 'next';

import { BRAND_ASSET_VERSION } from '../../../config/brand.ts';
import { SITE_CONFIG } from '../../../config/site.ts';
import type { BreadcrumbLink } from '../../../shared/contracts/navigation.ts';
import type { ToolConfig } from '../../../shared/contracts/tool-manifest.ts';
import { getToolConfig } from './domain/catalog.ts';
import {
  buildToolMetadata,
  buildToolsMainMetadata,
} from './domain/metadata.ts';
import {
  buildToolApplicationSchema,
  buildToolStructuredData,
  buildToolSubPageStructuredData,
  buildToolsMainStructuredData,
  type ToolApplicationSchema,
  type ToolStructuredData,
  type ToolStructuredDataItem,
  type ToolStructuredDataValidationResult,
} from './domain/structured-data.ts';

function requireToolConfig(toolId: string): ToolConfig {
  const tool = getToolConfig(toolId);

  if (!tool) {
    throw new Error(`Tool configuration not found: ${toolId}`);
  }

  return tool;
}

const CATALOG_SITE_CONTEXT = {
  ...SITE_CONFIG,
  assetVersion: BRAND_ASSET_VERSION,
};

export function generateToolMetadata(toolId: string): Metadata {
  return buildToolMetadata(CATALOG_SITE_CONTEXT, requireToolConfig(toolId));
}

/** 카탈로그에 등록하기 전인 도구도 같은 형식의 메타데이터를 쓰게 한다. */
export function createManifestMetadata(tool: ToolConfig): Metadata {
  return buildToolMetadata(CATALOG_SITE_CONTEXT, tool);
}

export function createManifestStructuredDataArray(
  tool: ToolConfig
): ToolStructuredDataItem[] {
  return toStructuredDataArray(buildToolStructuredData(SITE_CONFIG, tool));
}

function toStructuredDataArray({
  webPage,
  breadcrumb,
  application,
  faq,
  howTo,
}: ToolStructuredData): ToolStructuredDataItem[] {
  return [webPage, breadcrumb, application, faq, howTo].filter(
    (item): item is Exclude<typeof item, null> => item !== null
  );
}

export function generateToolsMainMetadata(): Metadata {
  return buildToolsMainMetadata(CATALOG_SITE_CONTEXT);
}

export function getToolUrl(toolId: string): string {
  return `${SITE_CONFIG.url}/tools/${toolId}`;
}

export function createToolApplicationSchema(
  tool: ToolConfig
): ToolApplicationSchema {
  return buildToolApplicationSchema(SITE_CONFIG, tool);
}

export function createToolStructuredData(toolId: string): ToolStructuredData {
  return buildToolStructuredData(SITE_CONFIG, requireToolConfig(toolId));
}

export function createToolSubPageStructuredData(options: {
  toolId: string;
  path: string;
  name: string;
  description: string;
  breadcrumbs: BreadcrumbLink[];
}): ToolStructuredData {
  const { toolId, ...page } = options;
  return buildToolSubPageStructuredData(
    SITE_CONFIG,
    requireToolConfig(toolId),
    page
  );
}

export function createToolsMainStructuredData(): ReturnType<
  typeof buildToolsMainStructuredData
> {
  return buildToolsMainStructuredData(SITE_CONFIG);
}

export function getToolStructuredDataArray(
  toolId: string
): ToolStructuredDataItem[] {
  return toStructuredDataArray(createToolStructuredData(toolId));
}

export function getToolSubPageStructuredDataArray(options: {
  toolId: string;
  path: string;
  name: string;
  description: string;
  breadcrumbs: BreadcrumbLink[];
}): ToolStructuredDataItem[] {
  return toStructuredDataArray(createToolSubPageStructuredData(options));
}

export function getToolsMainStructuredDataArray(): ToolStructuredDataItem[] {
  const { webPage, breadcrumb, itemList } = createToolsMainStructuredData();
  return [webPage, breadcrumb, itemList];
}

function getStructuredDataTypes(toolId: string): string[] {
  return getToolStructuredDataArray(toolId).map(item => item['@type']);
}

function resolveDefaultRequiredTypes(toolId: string): string[] {
  const tool = requireToolConfig(toolId);
  const types = ['WebPage', 'BreadcrumbList', 'WebApplication'];

  if (tool.faq && tool.faq.length > 0) {
    types.push('FAQPage');
  }
  if (tool.howTo && tool.howTo.length > 0) {
    types.push('HowTo');
  }

  return types;
}

export function validateToolStructuredData(
  toolId: string,
  requiredTypes: string[] = resolveDefaultRequiredTypes(toolId)
): ToolStructuredDataValidationResult {
  const presentTypes = getStructuredDataTypes(toolId);
  const missingTypes = requiredTypes.filter(
    requiredType => !presentTypes.includes(requiredType)
  );

  return {
    toolId,
    requiredTypes,
    presentTypes,
    missingTypes,
    isValid: missingTypes.length === 0,
  };
}

export function assertToolStructuredData(
  toolId: string,
  requiredTypes?: string[]
): ToolStructuredDataValidationResult {
  const result = validateToolStructuredData(toolId, requiredTypes);

  if (!result.isValid) {
    throw new Error(
      `[${toolId}] Missing structured data types: ${result.missingTypes.join(', ')}`
    );
  }

  return result;
}

export type { ToolStructuredDataValidationResult };
