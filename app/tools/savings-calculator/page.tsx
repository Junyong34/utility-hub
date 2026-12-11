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
import { SavingsCalculatorPageClient } from '@/modules/tools/savings-calculator/client';
import { SavingsCalculatorFAQ } from '@/modules/tools/savings-calculator/ui';

assertToolStructuredData('savings-calculator');
const TOOL_NAVIGATION_ITEMS = listToolNavigationItems();

export const metadata: Metadata = generateToolMetadata('savings-calculator');

export default function SavingsCalculatorPage() {
  const structuredData = getToolStructuredDataArray('savings-calculator');

  return (
    <>
      <JsonLdMultiple data={structuredData} />
      <ToolCatalogProvider items={TOOL_NAVIGATION_ITEMS}>
        <div className="min-h-screen bg-background pt-6 md:pt-24 xl:pt-28">
          <main className="mx-auto max-w-5xl space-y-8 px-4 pt-2 pb-16 sm:px-6 lg:px-8">
            <ToolPageHeader
              currentToolId="savings-calculator"
              breadcrumbItems={getToolBreadcrumbItems('savings-calculator')}
            />

            <section>
              <h1 className="text-3xl font-bold text-foreground">
                예금·적금 계산기
              </h1>
              <p className="mt-1 text-muted-foreground">
                예금과 적금의 세후 실수령액을 계산해드립니다. 단리/복리, 과세
                방식을 선택하여 정확한 이자와 수령액을 확인하세요.
              </p>
            </section>

            <Suspense
              fallback={<div className="text-muted-foreground">로딩 중...</div>}
            >
              <div className="space-y-8">
                <SavingsCalculatorPageClient />
                <CalculatorCategoryLinks currentToolId="savings-calculator" />
                <SavingsCalculatorFAQ />
              </div>
            </Suspense>
          </main>
        </div>
      </ToolCatalogProvider>
    </>
  );
}
