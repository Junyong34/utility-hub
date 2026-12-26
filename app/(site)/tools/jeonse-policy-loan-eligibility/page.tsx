import type { Metadata } from 'next';
import { JsonLdMultiple } from '@/components/seo';
import {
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
import { JeonsePolicyLoanForm } from '@/modules/tools/jeonse-policy-loan-eligibility/client';
import {
  JEONSE_POLICY,
  JEONSE_POLICY_LOAN_ELIGIBILITY_MANIFEST as tool,
} from '@/modules/tools/jeonse-policy-loan-eligibility/public';
import { JeonsePolicyLoanGuide } from '@/modules/tools/jeonse-policy-loan-eligibility/ui';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

assertToolStructuredData(tool.id);

export const metadata: Metadata = generateToolMetadata(tool.id);

export default function JeonsePolicyLoanEligibilityPage() {
  const navigationItems = listToolNavigationItems();
  const relatedTools = tool.relatedTools.flatMap(id => {
    const item = navigationItems.find(candidate => candidate.id === id);
    return item ? [{ href: item.href, label: item.name }] : [];
  });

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
                순자산 기준은 2026년 12월 31일 접수분까지{' '}
                {formatCurrencyToKoreanUnits(JEONSE_POLICY.assets.before)} 이하,
                2027년 1월 1일 접수분부터{' '}
                {formatCurrencyToKoreanUnits(JEONSE_POLICY.assets.after)}{' '}
                이하예요.
              </p>
              <p className="text-sm text-muted-foreground">
                정부가 청년 버팀목 나이를 만 39세까지 넓히고 버팀목 보증금
                기준을 1억원씩 올리겠다고 발표했어요. 시행일이 정해지지 않아
                지금은 현행 기준으로 판정해요.{' '}
                <a
                  href={JEONSE_POLICY.notices.plannedRelief}
                  className="text-primary-deep underline underline-offset-4 dark:text-primary"
                >
                  2026년 12월 22일 발표
                </a>
              </p>
              <p className="text-sm text-muted-foreground">
                원문 확인: 순자산 {JEONSE_POLICY.assets.checkedAt}, 그 밖의 요건{' '}
                {JEONSE_POLICY.checkedAt}
              </p>
              <p className="text-sm text-muted-foreground">
                공시 한도는 {JEONSE_POLICY.publishedLimitContractFrom} 이후
                체결한 계약 기준이에요. 이전 계약의 종전 한도, 대환, 협약
                기숙사·쉐어하우스는 기관에 확인하세요.
              </p>
            </header>
            <JeonsePolicyLoanForm relatedTools={relatedTools} />
            <JeonsePolicyLoanGuide />
          </div>
        </PaperPageShell>
      </ToolCatalogProvider>
    </>
  );
}
