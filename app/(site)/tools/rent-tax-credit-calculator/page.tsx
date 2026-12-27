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
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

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
                2026·2027년 귀속 · 기준 확인 {RENT_TAX_CREDIT_POLICY.checkedAt}
              </p>
            </header>
            <RentTaxCreditForm relatedTools={relatedTools} />
            <RentTaxCreditGuide />
          </div>
        </PaperPageShell>
      </ToolCatalogProvider>
    </>
  );
}
