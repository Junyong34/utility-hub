import type { Metadata } from 'next';
import { JsonLdMultiple } from '@/components/seo';
import {
  CalculatorCategoryLinks,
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
import { JeonseVsPurchaseForm } from '@/modules/tools/jeonse-vs-purchase-calculator/client';
import { JEONSE_VS_PURCHASE_CALCULATOR_MANIFEST } from '@/modules/tools/jeonse-vs-purchase-calculator/public';
import { JeonseVsPurchaseGuide } from '@/modules/tools/jeonse-vs-purchase-calculator/ui';
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

const tool = JEONSE_VS_PURCHASE_CALCULATOR_MANIFEST;
assertToolStructuredData(tool.id);

export const metadata: Metadata = generateToolMetadata(tool.id);

export default function JeonseVsPurchaseCalculatorPage() {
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
            className={pageContainerClassName('wide', 'flex flex-col gap-8')}
          >
            <header className="flex flex-col gap-2">
              <h1 className="text-3xl font-bold text-foreground">
                {tool.name}
              </h1>
              <p className="max-w-3xl text-muted-foreground break-keep">
                {tool.description}
              </p>
            </header>
            <JeonseVsPurchaseForm />
            <JeonseVsPurchaseGuide />
            <CalculatorCategoryLinks currentToolId={tool.id} />
          </div>
        </PaperPageShell>
      </ToolCatalogProvider>
    </>
  );
}
