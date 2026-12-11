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
  listToolNavigationItems,
} from '@/modules/tools/catalog/public';
import {
  assertToolStructuredData,
  generateToolMetadata,
  getToolStructuredDataArray,
} from '@/modules/tools/catalog/server';
import { LoanCalculatorPageClient } from '@/modules/tools/loan-calculator/client';
import { LoanCalculatorFAQ } from '@/modules/tools/loan-calculator/ui';

assertToolStructuredData('loan-calculator');
const TOOL_NAVIGATION_ITEMS = listToolNavigationItems();

export const metadata: Metadata = generateToolMetadata('loan-calculator');

export default function LoanCalculatorPage() {
  const structuredData = getToolStructuredDataArray('loan-calculator');

  return (
    <>
      <JsonLdMultiple data={structuredData} />
      <ToolCatalogProvider items={TOOL_NAVIGATION_ITEMS}>
        <div className="min-h-screen bg-background pt-6 md:pt-24 xl:pt-28">
          <main className="mx-auto max-w-5xl space-y-8 px-4 pt-2 pb-16 sm:px-6 lg:px-8">
            <ToolPageHeader
              currentToolId="loan-calculator"
              breadcrumbItems={getToolBreadcrumbItems('loan-calculator')}
            />

            <section>
              <h1 className="text-3xl font-bold text-foreground">
                대출 및 중도상환수수료 계산기
              </h1>
              <p className="mt-1 text-muted-foreground">
                대출 금액, 연 이자율, 상환 기간을 입력해 월 상환액과 총 비용을
                확인하고, 중도상환 시 수수료를 계산하세요.
              </p>
            </section>

            <Suspense
              fallback={<div className="text-muted-foreground">로딩 중...</div>}
            >
              <div className="space-y-8">
                <LoanCalculatorPageClient />
                <CalculatorCategoryLinks currentToolId="loan-calculator" />
                <LoanCalculatorFAQ />
              </div>
            </Suspense>
          </main>
        </div>
      </ToolCatalogProvider>
    </>
  );
}
