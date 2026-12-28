import Link from 'next/link';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { JsonLdMultiple } from '@/components/seo';
import { HomeBuyingFundsCalculatorForm } from '@/modules/tools/home-buying-funds-calculator/client';
import { HomeBuyingFundsGuideSection } from '@/modules/tools/home-buying-funds-calculator/ui';
import {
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

assertToolStructuredData('home-buying-funds-calculator');
const TOOL_NAVIGATION_ITEMS = listToolNavigationItems();

export const metadata: Metadata = generateToolMetadata(
  'home-buying-funds-calculator'
);

export default function HomeBuyingFundsCalculatorPage() {
  const structuredData = getToolStructuredDataArray(
    'home-buying-funds-calculator'
  );
  const hasMortgageLimitCalculator = isValidToolId('mortgage-limit-calculator');
  const giftTaxHref = TOOL_NAVIGATION_ITEMS.find(
    item => item.id === 'gift-tax-calculator'
  )?.href;
  const rentalYieldHref = isValidToolId('rental-yield-calculator')
    ? '/tools/rental-yield-calculator'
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
              currentToolId="home-buying-funds-calculator"
              breadcrumbItems={getToolBreadcrumbItems(
                'home-buying-funds-calculator'
              )}
            />

            <section>
              <h1 className="text-3xl font-bold text-foreground">
                주택 구입 비용 계산기
              </h1>
              <p className="mt-1 text-muted-foreground">
                집 살 때 필요한 돈과 아파트 매매 부대비용을 한 번에 계산하고,
                취득세·중개보수·등기비용·국민주택채권까지 자동으로 확인하세요.
              </p>
              {isValidToolId('affordable-home-price-calculator') ? (
                <p className="mt-2 text-sm break-keep">
                  아직 집값을 정하기 전이라면{' '}
                  <Link
                    className="font-semibold text-primary-text underline underline-offset-4"
                    href="/tools/affordable-home-price-calculator"
                  >
                    내 소득으로 살 수 있는 집값 보기
                  </Link>
                </p>
              ) : null}
            </section>

            <Suspense
              fallback={<div className="text-muted-foreground">로딩 중...</div>}
            >
              <HomeBuyingFundsCalculatorForm
                hasMortgageLimitCalculator={hasMortgageLimitCalculator}
                giftTaxHref={giftTaxHref}
                rentalYieldHref={rentalYieldHref}
              />
            </Suspense>

            <HomeBuyingFundsGuideSection />
          </div>
        </PaperPageShell>
      </ToolCatalogProvider>
    </>
  );
}
