import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { JsonLdMultiple } from '@/components/seo';
import { MORTGAGE_RATES_PATH } from '@/modules/mortgage-rates/public';
import { loadMortgageRateSummary } from '@/modules/mortgage-rates/server';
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
import { MortgageLimitCalculatorForm } from '@/modules/tools/mortgage-limit-calculator/client';
import { MORTGAGE_LIMIT_POLICY } from '@/modules/tools/mortgage-limit-calculator/public';
import {
  MortgageLimitFAQ,
  MortgageLimitGuideSection,
} from '@/modules/tools/mortgage-limit-calculator/ui';
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

assertToolStructuredData('mortgage-limit-calculator');
const TOOL_NAVIGATION_ITEMS = listToolNavigationItems();

export const metadata: Metadata = generateToolMetadata(
  'mortgage-limit-calculator'
);

export default async function MortgageLimitCalculatorPage() {
  const structuredData = getToolStructuredDataArray(
    'mortgage-limit-calculator'
  );
  const rateSummary = await loadMortgageRateSummary();
  const mortgageDisclosure = rateSummary.disclosures.items.find(
    item => item.id === 'mortgage'
  );
  const mortgageRange = mortgageDisclosure?.range ?? null;
  const defaultRate = mortgageRange
    ? Math.round(((mortgageRange.minRate + mortgageRange.maxRate) / 2) * 100) /
      100
    : MORTGAGE_LIMIT_POLICY.defaultLoanRateFallback;

  const homeBuyingFundsHref = isValidToolId('home-buying-funds-calculator')
    ? '/tools/home-buying-funds-calculator'
    : null;
  const dsrCalculatorHref = isValidToolId('dsr-calculator')
    ? '/tools/dsr-calculator'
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
              currentToolId="mortgage-limit-calculator"
              breadcrumbItems={getToolBreadcrumbItems(
                'mortgage-limit-calculator'
              )}
            />

            <section>
              <h1 className="text-3xl font-bold text-foreground">
                주담대 한도 계산기
              </h1>
              <p className="mt-1 text-muted-foreground">
                매매가·담보 시가, 소재지, 연소득, 기존 대출을 바탕으로 LTV·총액
                상한·스트레스 DSR 중 예상 대출 한도와 방공제 후 실수령액을
                확인하세요.
              </p>
            </section>

            <Suspense
              fallback={<div className="text-muted-foreground">로딩 중...</div>}
            >
              <MortgageLimitCalculatorForm
                defaultRate={defaultRate}
                rateReference={{
                  minRate: mortgageRange?.minRate ?? null,
                  maxRate: mortgageRange?.maxRate ?? null,
                  disclosureMonth:
                    mortgageDisclosure?.latestDisclosureMonth ?? null,
                  sourceName: rateSummary.disclosures.sourceName,
                  isSampleData: rateSummary.isSampleData,
                }}
                homeBuyingFundsHref={homeBuyingFundsHref}
                dsrCalculatorHref={dsrCalculatorHref}
                loanCalculatorHref={loanCalculatorHref}
                mortgageRatesHref={MORTGAGE_RATES_PATH}
              />
            </Suspense>

            <MortgageLimitGuideSection />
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
                    className="text-primary-deep underline-offset-4 hover:underline dark:text-primary"
                  >
                    대출 계산기는 왜 월 상환액보다 총이자를 먼저 봐야 할까?
                  </Link>
                </li>
                <li>
                  <Link
                    href="/blog/investment/apartment-purchase-extra-costs-checklist"
                    className="text-primary-deep underline-offset-4 hover:underline dark:text-primary"
                  >
                    아파트 매매 부대비용 총정리: 취득세·중개보수·등기비용 계산
                  </Link>
                </li>
              </ul>
            </section>
            <CalculatorCategoryLinks currentToolId="mortgage-limit-calculator" />
            <MortgageLimitFAQ />
          </div>
        </PaperPageShell>
      </ToolCatalogProvider>
    </>
  );
}
