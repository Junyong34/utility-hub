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
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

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
        <PaperPageShell variant="calm" className="pt-6 md:pt-24 xl:pt-28">
          <div
            className={pageContainerClassName('wide', 'space-y-8 pt-2 pb-16')}
          >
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
                <CalculatorCategoryLinks currentToolId="dsr-calculator" />
                <DsrCalculatorFAQ />
              </div>
            </Suspense>
          </div>
        </PaperPageShell>
      </ToolCatalogProvider>
    </>
  );
}
