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
import { MortgageRefinanceForm } from '@/modules/tools/mortgage-refinance-calculator/client';
import { MORTGAGE_REFINANCE_CALCULATOR_MANIFEST } from '@/modules/tools/mortgage-refinance-calculator/public';
import { MortgageRefinanceGuide } from '@/modules/tools/mortgage-refinance-calculator/ui';
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

const tool = MORTGAGE_REFINANCE_CALCULATOR_MANIFEST;
assertToolStructuredData(tool.id);

export const metadata: Metadata = generateToolMetadata(tool.id);

export default function MortgageRefinanceCalculatorPage() {
  return (
    <>
      <JsonLdMultiple data={getToolStructuredDataArray(tool.id)} />
      <ToolCatalogProvider items={listToolNavigationItems()}>
        <PaperPageShell
          variant="calm"
          className="bg-cream-soft bg-none pt-6 pb-16 md:pt-24 xl:pt-28"
        >
          <div className={pageContainerClassName('wide', 'pt-2 pb-6')}>
            <ToolPageHeader
              currentToolId={tool.id}
              breadcrumbItems={getToolBreadcrumbItems(tool.id)}
            />
          </div>
          <div
            className={pageContainerClassName('wide', 'flex flex-col gap-10')}
          >
            <header className="flex flex-col gap-2">
              <h1 className="text-[1.75rem] font-bold tracking-tight text-foreground sm:text-4xl">
                {tool.name}
              </h1>
              <p className="max-w-3xl text-muted-foreground break-keep">
                제안받은 금리로 옮길 때 드는 비용을 언제 돌려받는지 계산해요.
              </p>
            </header>
            <MortgageRefinanceForm />
            <MortgageRefinanceGuide />
            <CalculatorCategoryLinks currentToolId={tool.id} />
          </div>
        </PaperPageShell>
      </ToolCatalogProvider>
    </>
  );
}
