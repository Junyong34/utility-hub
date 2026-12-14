import type { Metadata } from 'next';
import Link from 'next/link';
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
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

assertToolStructuredData('savings-calculator');
const TOOL_NAVIGATION_ITEMS = listToolNavigationItems();

export const metadata: Metadata = generateToolMetadata('savings-calculator');

export default function SavingsCalculatorPage() {
  const structuredData = getToolStructuredDataArray('savings-calculator');

  return (
    <>
      <JsonLdMultiple data={structuredData} />
      <ToolCatalogProvider items={TOOL_NAVIGATION_ITEMS}>
        <PaperPageShell variant="calm" className="pt-6 md:pt-24 xl:pt-28">
          <div
            className={pageContainerClassName('wide', 'space-y-8 pt-2 pb-16')}
          >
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
                <section
                  aria-label="관련 블로그 가이드"
                  className="rounded-lg border border-hairline-soft bg-card p-5"
                >
                  <h2 className="text-base font-bold text-foreground">
                    함께 읽으면 좋은 실전 가이드
                  </h2>
                  <ul className="mt-3 space-y-2 text-sm">
                    <li>
                      <Link
                        href="/blog/investment/savings-calculator-guide"
                        className="text-primary underline-offset-4 hover:underline"
                      >
                        예금·적금 이자 차이, 왜 같은 금리라도 만기 실수령액이
                        다를까?
                      </Link>
                    </li>
                  </ul>
                </section>
                <CalculatorCategoryLinks currentToolId="savings-calculator" />
                <SavingsCalculatorFAQ />
              </div>
            </Suspense>
          </div>
        </PaperPageShell>
      </ToolCatalogProvider>
    </>
  );
}
