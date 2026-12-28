import Link from 'next/link';
import type { ComponentType, ReactNode } from 'react';
import { JsonLdMultiple } from '@/components/seo';
import {
  ToolCatalogProvider,
  ToolPageHeader,
} from '@/modules/tools/catalog/client';
import {
  getToolBreadcrumbItems,
  listToolNavigationItems,
  type ToolId,
  type ToolManifest,
} from '@/modules/tools/catalog/public';
import { getToolStructuredDataArray } from '@/modules/tools/catalog/server';
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

interface CalculatorPageProps {
  tool: ToolManifest & { id: ToolId };
  dateLabel?: string;
  policy: { from: string; through: string; checkedAt: string };
  Form: ComponentType<{ children: ReactNode }>;
  children: ReactNode;
  nextStep?: ReactNode;
}

export function CalculatorPage({
  tool,
  policy,
  dateLabel = '공고일',
  Form,
  nextStep,
  children,
}: CalculatorPageProps) {
  const items = listToolNavigationItems();
  return (
    <>
      <JsonLdMultiple data={getToolStructuredDataArray(tool.id)} />
      <ToolCatalogProvider items={items}>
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
              'flex min-w-0 flex-col gap-8 break-keep'
            )}
          >
            <header className="space-y-2">
              <h1 className="text-3xl font-bold">{tool.name}</h1>
              <p className="text-muted-foreground">{tool.description}</p>
              <p className="text-sm text-muted-foreground">
                지원 {dateLabel} {policy.from} ~ {policy.through} · 원문 확인{' '}
                {policy.checkedAt}
              </p>
            </header>
            <Form>
              <nav
                aria-label="결과 기준 다음 단계"
                className="flex flex-wrap gap-4 font-medium underline underline-offset-4"
              >
                {nextStep}
                {tool.relatedTools?.map(id => {
                  const item = items.find(t => t.id === id);
                  return (
                    item && (
                      <Link key={id} href={item.href}>
                        {item.name}
                      </Link>
                    )
                  );
                })}
              </nav>
            </Form>
            <section
              aria-label="이어서 확인하기"
              className="rounded-lg border border-hairline-soft bg-card p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-foreground">
                  이어서 확인하는 계산기
                </h2>
                <Link
                  href="/tools"
                  className="text-xs font-medium text-primary-deep underline-offset-4 hover:underline dark:text-primary"
                >
                  전체 도구 보기 →
                </Link>
              </div>
              <nav
                aria-label="관련 계산기"
                className="mt-3 flex flex-wrap gap-3 text-sm font-medium"
              >
                {tool.relatedTools?.map(id => {
                  const item = items.find(t => t.id === id);
                  return (
                    item && (
                      <Link
                        key={id}
                        href={item.href}
                        className="rounded-md border border-hairline-soft bg-surface px-3 py-1.5 text-foreground transition-colors hover:bg-muted"
                      >
                        {item.name}
                      </Link>
                    )
                  );
                })}
              </nav>
            </section>
            <section className="space-y-3">
              <h2 className="text-xl font-semibold">자주 묻는 질문</h2>
              {tool.faq?.map(({ question, answer }) => (
                <details
                  key={question}
                  className="rounded-lg border border-hairline-soft bg-card p-4"
                >
                  <summary className="cursor-pointer font-medium">
                    {question}
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {answer}
                  </p>
                </details>
              ))}
            </section>
            {children}
          </div>
        </PaperPageShell>
      </ToolCatalogProvider>
    </>
  );
}
