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
        <div className="min-h-screen bg-background pt-6 md:pt-24 xl:pt-28">
          <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 pt-2 pb-16 sm:px-6 lg:px-8">
            <ToolPageHeader
              currentToolId={tool.id}
              breadcrumbItems={getToolBreadcrumbItems(tool.id)}
            />
            <header className="flex flex-col gap-2">
              <h1 className="text-3xl font-bold text-foreground">
                {tool.name}
              </h1>
              <p className="text-muted-foreground">{tool.description}</p>
            </header>
            <RentalYieldForm purchaseCostsHref={purchaseCostsHref} />
            <RentalYieldGuide />
          </main>
        </div>
      </ToolCatalogProvider>
    </>
  );
}
