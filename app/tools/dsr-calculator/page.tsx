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
import { DsrCalculatorForm } from '@/modules/tools/dsr-calculator/client';
import { DsrCalculatorFAQ } from '@/modules/tools/dsr-calculator/ui';

assertToolStructuredData('dsr-calculator');
const TOOL_NAVIGATION_ITEMS = listToolNavigationItems();

export const metadata: Metadata = generateToolMetadata('dsr-calculator');

export default function DsrCalculatorPage() {
  const structuredData = getToolStructuredDataArray('dsr-calculator');
  const mortgageLimitHref = isValidToolId('mortgage-limit-calculator')
    ? '/tools/mortgage-limit-calculator'
    : null;
  const loanCalculatorHref = isValidToolId('loan-calculator')
    ? '/tools/loan-calculator'
    : null;

  return (
    <>
      <JsonLdMultiple data={structuredData} />
      <ToolCatalogProvider items={TOOL_NAVIGATION_ITEMS}>
        <div className="min-h-screen bg-background pt-6 md:pt-24 xl:pt-28">
          <main className="mx-auto max-w-5xl space-y-8 px-4 pt-2 pb-16 sm:px-6 lg:px-8">
            <ToolPageHeader
              currentToolId="dsr-calculator"
              breadcrumbItems={getToolBreadcrumbItems('dsr-calculator')}
            />

            <section>
              <h1 className="text-3xl font-bold text-foreground">DSR 계산기</h1>
              <p className="mt-1 text-muted-foreground">
                연소득, 보유 대출, 신규 대출 조건을 입력해 현재 DSR과 스트레스
                DSR, 가능한 신규 대출 한도를 확인하세요.
              </p>
            </section>

            <Suspense
              fallback={<div className="text-muted-foreground">로딩 중...</div>}
            >
              <div className="space-y-8">
                <DsrCalculatorForm
                  mortgageLimitHref={mortgageLimitHref}
                  loanCalculatorHref={loanCalculatorHref}
                />
                <CalculatorCategoryLinks currentToolId="dsr-calculator" />
                <DsrCalculatorFAQ />
              </div>
            </Suspense>
          </main>
        </div>
      </ToolCatalogProvider>
    </>
  );
}
