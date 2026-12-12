import type { Metadata } from 'next';
import { JsonLdMultiple } from '@/components/seo';
import {
  ToolCatalogProvider,
  ToolPageHeader,
} from '@/modules/tools/catalog/client';
import {
  getToolBreadcrumbItems,
  getToolConfig,
  listToolNavigationItems,
} from '@/modules/tools/catalog/public';
import {
  assertToolStructuredData,
  generateToolMetadata,
  getToolStructuredDataArray,
} from '@/modules/tools/catalog/server';
import { RentTaxCreditForm } from '@/modules/tools/rent-tax-credit-calculator/client';
import {
  RENT_TAX_CREDIT_CALCULATOR_MANIFEST,
  RENT_TAX_CREDIT_POLICY,
} from '@/modules/tools/rent-tax-credit-calculator/public';
import { RentTaxCreditGuide } from '@/modules/tools/rent-tax-credit-calculator/ui';

const tool = RENT_TAX_CREDIT_CALCULATOR_MANIFEST;
assertToolStructuredData(tool.id);

export const metadata: Metadata = generateToolMetadata(tool.id);

export default function RentTaxCreditCalculatorPage() {
  const relatedTools = [
    'rent-conversion-calculator',
    'jeonse-guarantee-calculator',
  ].flatMap(id => {
    const related = getToolConfig(id);
    return related ? [{ href: `/tools/${id}`, label: related.name }] : [];
  });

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
              <p className="text-sm text-muted-foreground">
                2026년 귀속 · 기준 확인 {RENT_TAX_CREDIT_POLICY.checkedAt}
              </p>
            </header>
            <RentTaxCreditForm relatedTools={relatedTools} />
            <RentTaxCreditGuide />
          </main>
        </div>
      </ToolCatalogProvider>
    </>
  );
}
