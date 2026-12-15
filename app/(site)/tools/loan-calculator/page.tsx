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
import { LoanCalculatorPageClient } from '@/modules/tools/loan-calculator/client';
import { LoanCalculatorFAQ } from '@/modules/tools/loan-calculator/ui';
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

assertToolStructuredData('loan-calculator');
const TOOL_NAVIGATION_ITEMS = listToolNavigationItems();

export const metadata: Metadata = generateToolMetadata('loan-calculator');

export default function LoanCalculatorPage() {
  const structuredData = getToolStructuredDataArray('loan-calculator');

  return (
    <>
      <JsonLdMultiple data={structuredData} />
      <ToolCatalogProvider items={TOOL_NAVIGATION_ITEMS}>
        <PaperPageShell variant="calm" className="pt-6 md:pt-24 xl:pt-28">
          <div
            className={pageContainerClassName('wide', 'space-y-8 pt-2 pb-16')}
          >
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
                        href="/blog/investment/loan-calculator-total-interest-guide"
                        className="text-primary underline-offset-4 hover:underline"
                      >
                        대출 계산기는 왜 월 상환액보다 총이자를 먼저 봐야 할까?
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/blog/investment/apartment-purchase-extra-costs-checklist"
                        className="text-primary underline-offset-4 hover:underline"
                      >
                        아파트 매매 부대비용 총정리: 취득세부터 법무사 비용까지
                      </Link>
                    </li>
                  </ul>
                </section>
                <CalculatorCategoryLinks currentToolId="loan-calculator" />
                <LoanCalculatorFAQ />
              </div>
            </Suspense>
          </div>
        </PaperPageShell>
      </ToolCatalogProvider>
    </>
  );
}
