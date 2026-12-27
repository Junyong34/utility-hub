import type { Metadata } from 'next';
import { JsonLdMultiple } from '@/components/seo';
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
import { PurchasePolicyLoanForm } from '@/modules/tools/purchase-policy-loan-eligibility/client';
import {
  PURCHASE_POLICY,
  PURCHASE_POLICY_LOAN_ELIGIBILITY_MANIFEST as tool,
} from '@/modules/tools/purchase-policy-loan-eligibility/public';
import { PurchasePolicyLoanGuide } from '@/modules/tools/purchase-policy-loan-eligibility/ui';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

assertToolStructuredData(tool.id);

export const metadata: Metadata = generateToolMetadata(tool.id);

export default function PurchasePolicyLoanEligibilityPage() {
  const navigationItems = listToolNavigationItems();
  const relatedTools = navigationItems
    .filter(
      item => tool.relatedTools.includes(item.id) && isValidToolId(item.id)
    )
    .map(({ href, name }) => ({ href, label: name }));

  return (
    <>
      <JsonLdMultiple data={getToolStructuredDataArray(tool.id)} />
      <ToolCatalogProvider items={navigationItems}>
        <PaperPageShell variant="calm" className="pt-6 pb-24 md:pt-24 xl:pt-28">
          <div className={pageContainerClassName('wide', 'pt-2 pb-6')}>
            <ToolPageHeader
              currentToolId={tool.id}
              breadcrumbItems={getToolBreadcrumbItems(tool.id)}
            />
          </div>
          <div
            className={pageContainerClassName(
              'narrow',
              'flex min-w-0 flex-col gap-8'
            )}
          >
            <header className="flex flex-col gap-2">
              <h1 className="text-3xl font-bold text-foreground">
                {tool.name}
              </h1>
              <p className="text-muted-foreground">{tool.description}</p>
              <p className="text-sm text-muted-foreground">
                디딤돌과 신생아 특례의 순자산 기준은 2026년 12월 31일 접수분까지{' '}
                {formatCurrencyToKoreanUnits(PURCHASE_POLICY.fundAssets.before)}{' '}
                이하, 2027년 1월 1일 접수분부터{' '}
                {formatCurrencyToKoreanUnits(PURCHASE_POLICY.fundAssets.after)}{' '}
                이하예요.{' '}
                <a
                  href={PURCHASE_POLICY.fundAssets.href}
                  className="text-primary-deep underline underline-offset-4 dark:text-primary"
                >
                  기금 공지
                </a>
              </p>
              <p className="text-sm text-muted-foreground">
                원문 확인: 순자산 {PURCHASE_POLICY.fundAssets.checkedAt}, 그
                밖의 요건 {PURCHASE_POLICY.checkedAt}
              </p>
              <p className="text-sm text-muted-foreground">
                2025년 6월 28일 이후 계약한 일반 구입용도 기준입니다. 이전 계약,
                토지임대부 및 대환 등은 기관에 확인해 주세요.
              </p>
            </header>
            <PurchasePolicyLoanForm relatedTools={relatedTools} />
            <PurchasePolicyLoanGuide />
          </div>
        </PaperPageShell>
      </ToolCatalogProvider>
    </>
  );
}
