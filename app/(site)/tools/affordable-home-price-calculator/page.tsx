import type { Metadata } from 'next';
import { JsonLdMultiple } from '@/components/seo';
import { listApartmentDistricts } from '@/modules/apartments/server';
import { loadMortgageRateSummary } from '@/modules/mortgage-rates/server';
import { AffordableHomePriceForm } from '@/modules/tools/affordable-home-price-calculator/client';
import { AFFORDABLE_HOME_PRICE_CALCULATOR_MANIFEST } from '@/modules/tools/affordable-home-price-calculator/public';
import { AffordableHomePriceGuide } from '@/modules/tools/affordable-home-price-calculator/ui';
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
import { MORTGAGE_LIMIT_POLICY } from '@/modules/tools/mortgage-limit-calculator/public';
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

const tool = AFFORDABLE_HOME_PRICE_CALCULATOR_MANIFEST;
assertToolStructuredData(tool.id);

export const metadata: Metadata = generateToolMetadata(tool.id);

export default async function AffordableHomePriceCalculatorPage() {
  const { disclosures } = await loadMortgageRateSummary();
  const range = disclosures.items.find(item => item.id === 'mortgage')?.range;
  const defaultRate = range
    ? Math.round(((range.minRate + range.maxRate) / 2) * 100) / 100
    : MORTGAGE_LIMIT_POLICY.defaultLoanRateFallback;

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
              <p className="text-muted-foreground break-keep">
                {tool.description}
              </p>
            </header>
            <AffordableHomePriceForm
              defaultRate={defaultRate}
              searchableRegionCodes={listApartmentDistricts().map(
                district => district.districtCode
              )}
            />
            <AffordableHomePriceGuide />
            <CalculatorCategoryLinks currentToolId={tool.id} />
          </div>
        </PaperPageShell>
      </ToolCatalogProvider>
    </>
  );
}
