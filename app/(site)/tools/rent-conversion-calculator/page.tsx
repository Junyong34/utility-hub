import type { Metadata } from 'next';
import { Suspense } from 'react';
import { JsonLdMultiple } from '@/components/seo';
import {
  CalculatorCategoryLinks,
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
import { RentConversionForm } from '@/modules/tools/rent-conversion-calculator/client';
import {
  LegalCapGuide,
  RentConversionFAQ,
} from '@/modules/tools/rent-conversion-calculator/ui';
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

assertToolStructuredData('rent-conversion-calculator');
const TOOL_NAVIGATION_ITEMS = listToolNavigationItems();

const BROKERAGE_TOOL_ID = 'brokerage-fee-calculator';

export const metadata: Metadata = generateToolMetadata(
  'rent-conversion-calculator'
);

export default function RentConversionCalculatorPage() {
  const structuredData = getToolStructuredDataArray(
    'rent-conversion-calculator'
  );

  return (
    <>
      <JsonLdMultiple data={structuredData} />
      <ToolCatalogProvider items={TOOL_NAVIGATION_ITEMS}>
        <PaperPageShell variant="calm" className="pt-6 pb-16 md:pt-24 xl:pt-28">
          <div className={pageContainerClassName('wide', 'pt-2 pb-6')}>
            <ToolPageHeader
              currentToolId="rent-conversion-calculator"
              breadcrumbItems={getToolBreadcrumbItems(
                'rent-conversion-calculator'
              )}
            />
          </div>

          <div className={pageContainerClassName('narrow', 'space-y-8')}>
            <section>
              <h1 className="text-3xl font-bold text-foreground">
                전월세 전환 계산기
              </h1>
              <p className="mt-1 text-muted-foreground">
                전세를 월세로, 월세를 전세로 바꾸거나 보증금을 조정할 때 얼마가
                되는지 확인하세요.
              </p>
            </section>

            <Suspense
              fallback={<div className="text-muted-foreground">로딩 중...</div>}
            >
              <RentConversionForm
                brokerageCalculatorHref={
                  isValidToolId(BROKERAGE_TOOL_ID)
                    ? `/tools/${BROKERAGE_TOOL_ID}`
                    : null
                }
              />
            </Suspense>

            <LegalCapGuide />
            <CalculatorCategoryLinks currentToolId="rent-conversion-calculator" />
            <RentConversionFAQ />
          </div>
        </PaperPageShell>
      </ToolCatalogProvider>
    </>
  );
}
