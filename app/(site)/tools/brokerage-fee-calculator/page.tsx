import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { JsonLdMultiple } from '@/components/seo';
import { BrokerageFeeForm } from '@/modules/tools/brokerage-fee-calculator/client';
import {
  BrokerageFeeFAQ,
  BrokerageRateGuide,
} from '@/modules/tools/brokerage-fee-calculator/ui';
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

assertToolStructuredData('brokerage-fee-calculator');
const TOOL_NAVIGATION_ITEMS = listToolNavigationItems();

const HOME_BUYING_FUNDS_TOOL_ID = 'home-buying-funds-calculator';
const RENT_CONVERSION_TOOL_ID = 'rent-conversion-calculator';

export const metadata: Metadata = generateToolMetadata(
  'brokerage-fee-calculator'
);

export default function BrokerageFeeCalculatorPage() {
  const structuredData = getToolStructuredDataArray('brokerage-fee-calculator');

  return (
    <>
      <JsonLdMultiple data={structuredData} />
      <ToolCatalogProvider items={TOOL_NAVIGATION_ITEMS}>
        <PaperPageShell variant="calm" className="pt-6 pb-16 md:pt-24 xl:pt-28">
          <div className={pageContainerClassName('wide', 'pt-2 pb-6')}>
            <ToolPageHeader
              currentToolId="brokerage-fee-calculator"
              breadcrumbItems={getToolBreadcrumbItems(
                'brokerage-fee-calculator'
              )}
            />
          </div>

          <div className={pageContainerClassName('narrow', 'space-y-8')}>
            <section>
              <h1 className="text-3xl font-bold text-foreground">
                중개보수 계산기
              </h1>
              <p className="mt-1 text-muted-foreground">
                매매·전세·월세 주택 거래 시 법정 중개보수 상한요율과 한도액,
                과세 유형별 부가세 포함 총액을 확인하세요.
              </p>
            </section>

            <Suspense
              fallback={<div className="text-muted-foreground">로딩 중...</div>}
            >
              <BrokerageFeeForm
                homeBuyingFundsHref={
                  isValidToolId(HOME_BUYING_FUNDS_TOOL_ID)
                    ? `/tools/${HOME_BUYING_FUNDS_TOOL_ID}`
                    : null
                }
                rentConversionHref={
                  isValidToolId(RENT_CONVERSION_TOOL_ID)
                    ? `/tools/${RENT_CONVERSION_TOOL_ID}`
                    : null
                }
              />
            </Suspense>

            <BrokerageRateGuide />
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
                    href="/blog/investment/apartment-purchase-extra-costs-checklist"
                    className="text-primary-deep underline-offset-4 hover:underline dark:text-primary"
                  >
                    아파트 매매 부대비용 총정리: 중개보수
                    상한요율·취득세·등기비용
                  </Link>
                </li>
                <li>
                  <Link
                    href="/moving"
                    className="text-primary-deep underline-offset-4 hover:underline dark:text-primary"
                  >
                    계약부터 전입신고까지 입주·이사 준비 4단계 체크리스트
                  </Link>
                </li>
              </ul>
            </section>
            <CalculatorCategoryLinks currentToolId="brokerage-fee-calculator" />
            <BrokerageFeeFAQ />
          </div>
        </PaperPageShell>
      </ToolCatalogProvider>
    </>
  );
}
