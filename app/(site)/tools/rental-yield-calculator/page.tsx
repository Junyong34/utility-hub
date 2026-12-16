import type { Metadata } from 'next';
import { JsonLdMultiple } from '@/components/seo';
import {
  ToolCatalogProvider,
  ToolPageHeader,
} from '@/modules/tools/catalog/client';
import {
  getToolBreadcrumbItems,
  isValidToolId,
  listToolNavigationItems,
} from '@/modules/tools/catalog/public';
import {
  assertToolStructuredData,
  generateToolMetadata,
  getToolStructuredDataArray,
} from '@/modules/tools/catalog/server';
import { RentalYieldForm } from '@/modules/tools/rental-yield-calculator/client';
import { RENTAL_YIELD_CALCULATOR_MANIFEST } from '@/modules/tools/rental-yield-calculator/public';
import { RentalYieldGuide } from '@/modules/tools/rental-yield-calculator/ui';
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

const tool = RENTAL_YIELD_CALCULATOR_MANIFEST;
assertToolStructuredData(tool.id);

export const metadata: Metadata = generateToolMetadata(tool.id);

export default function RentalYieldCalculatorPage() {
  const purchaseCostsHref = isValidToolId('home-buying-funds-calculator')
    ? '/tools/home-buying-funds-calculator'
    : null;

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
            </header>
            <RentalYieldForm purchaseCostsHref={purchaseCostsHref} />
            <RentalYieldGuide />
          </div>
        </PaperPageShell>
      </ToolCatalogProvider>
    </>
  );
}
