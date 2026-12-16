import type { Metadata } from 'next';
import { JsonLdMultiple } from '@/components/seo';
import {
  ToolCatalogProvider,
  ToolPageHeader,
} from '@/modules/tools/catalog/client';
import {
  getToolBreadcrumbItems,
  listToolNavigationItems,
} from '@/modules/tools/catalog/public';
import {
  assertToolStructuredData,
  generateToolMetadata,
  getToolStructuredDataArray,
} from '@/modules/tools/catalog/server';
import { HugGuaranteeForm } from '@/modules/tools/jeonse-guarantee-calculator/client';
import {
  JEONSE_GUARANTEE_CALCULATOR_MANIFEST,
  HUG_POLICY,
} from '@/modules/tools/jeonse-guarantee-calculator/public';
import { HugGuaranteeGuide } from '@/modules/tools/jeonse-guarantee-calculator/ui';
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

const tool = JEONSE_GUARANTEE_CALCULATOR_MANIFEST;
assertToolStructuredData(tool.id);

export const metadata: Metadata = generateToolMetadata(tool.id);

export default function JeonseGuaranteeCalculatorPage() {
  return (
    <>
      <JsonLdMultiple data={getToolStructuredDataArray(tool.id)} />
      <ToolCatalogProvider items={listToolNavigationItems()}>
        <PaperPageShell variant="calm" className="pt-6 pb-16 md:pt-24 xl:pt-28">
          <div className={pageContainerClassName('wide', 'pt-2 pb-6')}>
            <ToolPageHeader
              currentToolId={tool.id}
              breadcrumbItems={getToolBreadcrumbItems(tool.id)}
            />
          </div>
          <div
            className={pageContainerClassName('narrow', 'flex flex-col gap-8')}
          >
            <header className="flex flex-col gap-2">
              <h1 className="text-3xl font-bold text-foreground">
                {tool.name}
              </h1>
              <p className="text-muted-foreground">{tool.description}</p>
              <p className="text-sm text-muted-foreground">
                HUG 개인 임차인 기준 · 확인 {HUG_POLICY.checkedAt}
              </p>
            </header>
            <HugGuaranteeForm />
            <HugGuaranteeGuide />
          </div>
        </PaperPageShell>
      </ToolCatalogProvider>
    </>
  );
}
