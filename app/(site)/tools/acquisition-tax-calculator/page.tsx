import type { Metadata } from 'next';
import Link from 'next/link';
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
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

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
        <PaperPageShell variant="calm" className="pt-6 pb-16 md:pt-24 xl:pt-28">
          <div className={pageContainerClassName('wide', 'pt-2 pb-6')}>
            <ToolPageHeader
              currentToolId="acquisition-tax-calculator"
              breadcrumbItems={getToolBreadcrumbItems(
                'acquisition-tax-calculator'
              )}
            />
          </div>

          <div className={pageContainerClassName('narrow', 'space-y-8')}>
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
                    href="/blog/investment/first-time-buyer-acquisition-tax-guide"
                    className="text-primary-deep underline-offset-4 hover:underline dark:text-primary"
                  >
                    생애최초 취득세 감면, 조건·한도·추징 주의사항 총정리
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
                <li>
                  <Link
                    href="/blog/investment/national-housing-bond-cost-guide"
                    className="text-primary-deep underline-offset-4 hover:underline dark:text-primary"
                  >
                    국민주택채권 실부담액, 매입액보다 적은 이유와 계산법
                  </Link>
                </li>
              </ul>
            </section>
            <CalculatorCategoryLinks currentToolId="acquisition-tax-calculator" />
            <AcquisitionTaxFAQ />
          </div>
        </PaperPageShell>
      </ToolCatalogProvider>
    </>
  );
}
