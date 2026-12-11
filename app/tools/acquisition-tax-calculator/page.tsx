import type { Metadata } from 'next';
import { Suspense } from 'react';
import { JsonLdMultiple } from '@/components/seo';
import { AcquisitionTaxForm } from '@/modules/tools/acquisition-tax-calculator/client';
import {
  AcquisitionTaxFAQ,
  AcquisitionTaxGuideSection,
} from '@/modules/tools/acquisition-tax-calculator/ui';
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

assertToolStructuredData('acquisition-tax-calculator');
const TOOL_NAVIGATION_ITEMS = listToolNavigationItems();

const HOME_BUYING_FUNDS_TOOL_ID = 'home-buying-funds-calculator';

export const metadata: Metadata = generateToolMetadata(
  'acquisition-tax-calculator'
);

export default function AcquisitionTaxCalculatorPage() {
  const structuredData = getToolStructuredDataArray(
    'acquisition-tax-calculator'
  );

  return (
    <>
      <JsonLdMultiple data={structuredData} />
      <ToolCatalogProvider items={TOOL_NAVIGATION_ITEMS}>
        <div className="min-h-screen bg-background pt-6 md:pt-24 xl:pt-28">
          <main className="mx-auto max-w-3xl space-y-8 px-4 pt-2 pb-16 sm:px-6 lg:px-8">
            <ToolPageHeader
              currentToolId="acquisition-tax-calculator"
              breadcrumbItems={getToolBreadcrumbItems(
                'acquisition-tax-calculator'
              )}
            />

            <section>
              <h1 className="text-3xl font-bold text-foreground">
                취득세 계산기
              </h1>
              <p className="mt-1 text-muted-foreground">
                매매가·전용면적·소재지·취득 후 주택 수를 입력하면
                취득세·지방교육세·농어촌특별세와 실효세율, 신고·납부 기한을 바로
                계산합니다.
              </p>
            </section>

            <Suspense
              fallback={<div className="text-muted-foreground">로딩 중...</div>}
            >
              <AcquisitionTaxForm
                homeBuyingFundsHref={
                  isValidToolId(HOME_BUYING_FUNDS_TOOL_ID)
                    ? `/tools/${HOME_BUYING_FUNDS_TOOL_ID}`
                    : null
                }
              />
            </Suspense>

            <AcquisitionTaxGuideSection />
            <CalculatorCategoryLinks currentToolId="acquisition-tax-calculator" />
            <AcquisitionTaxFAQ />
          </main>
        </div>
      </ToolCatalogProvider>
    </>
  );
}
