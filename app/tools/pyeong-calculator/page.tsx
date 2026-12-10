import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Breadcrumb, JsonLdMultiple } from '@/components/seo';
import {
  CalculatorCategoryLinks,
  ToolCatalogProvider,
  ToolSwitcher,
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
import { PyeongCalculatorForm } from '@/modules/tools/pyeong-calculator/client';
import {
  AreaGuideSection,
  PyeongCalculatorFAQ,
} from '@/modules/tools/pyeong-calculator/ui';

assertToolStructuredData('pyeong-calculator');
const TOOL_NAVIGATION_ITEMS = listToolNavigationItems();

export const metadata: Metadata = generateToolMetadata('pyeong-calculator');

export default function PyeongCalculatorPage() {
  const structuredData = getToolStructuredDataArray('pyeong-calculator');

  return (
    <>
      <JsonLdMultiple data={structuredData} />
      <ToolCatalogProvider items={TOOL_NAVIGATION_ITEMS}>
        <div className="min-h-screen bg-background pt-10 md:pt-24 xl:pt-32">
          <header className="border-b bg-card">
            <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
              <Breadcrumb
                items={getToolBreadcrumbItems('pyeong-calculator')}
                className="mb-4"
              />
              <ToolSwitcher currentToolId="pyeong-calculator" />
            </div>
          </header>

          <main className="mx-auto max-w-3xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
            <section>
              <h1 className="text-3xl font-bold text-foreground">
                평수 계산기
              </h1>
              <p className="mt-1 text-muted-foreground">
                ㎡와 평을 바로 바꾸고, 분양 공고의 공급면적을 넣어 전용 평수와
                공급 평형을 나란히 확인하세요.
              </p>
            </section>

            <Suspense
              fallback={<div className="text-muted-foreground">로딩 중...</div>}
            >
              <PyeongCalculatorForm />
            </Suspense>

            <AreaGuideSection />
            <CalculatorCategoryLinks currentToolId="pyeong-calculator" />
            <PyeongCalculatorFAQ />
          </main>
        </div>
      </ToolCatalogProvider>
    </>
  );
}
